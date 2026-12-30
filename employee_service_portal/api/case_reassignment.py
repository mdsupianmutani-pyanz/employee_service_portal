
import frappe
from frappe import _


# ============================================================
# ESP CASE REASSIGNMENT
# Step 82.12.496
#
# Validation foundation.
# No live database reassignment endpoint enabled yet.
# ============================================================


ALLOWED_REASSIGNMENT_ROLES = {
    "System Manager",
    "IT MANAGER",
}


ASSIGNMENT_RULES = {

    "VPN ACCESS REQUEST": {
        "Submitted": {
            "stage": "Manager Approval",
            "field": "reporting_manager_user",
            "role": "MANAGER",
        },
        "Manager Approved": {
            "stage": "IT Manager Approval",
            "field": "it_manager_user",
            "role": "IT MANAGER",
        },
        "IT Processing": {
            "stage": "IT Manager Approval",
            "field": "it_manager_user",
            "role": "IT MANAGER",
        },
    },

    "SHARED FOLDER REQUEST": {
        "Submitted": {
            "stage": "Manager Approval",
            "field": "reporting_manager_user",
            "role": "MANAGER",
        },
        "IT Processing": {
            "stage": "IT Manager Approval",
            "field": "it_manager_user",
            "role": "IT MANAGER",
        },
        "IT Manager Approve": {
            "stage": "Tech INFRA Processing",
            "field": "implementer_user",
            "role": "Tech INFRA",
        },
        "Implementer INFRA": {
            "stage": "Tech INFRA Processing",
            "field": "implementer_user",
            "role": "Tech INFRA",
        },
    },
}


def check_reassignment_permission():
    """Only System Manager and IT MANAGER may reassign cases."""

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            _("Please log in to continue."),
            frappe.PermissionError,
        )

    roles = set(frappe.get_roles(user))

    if not roles.intersection(ALLOWED_REASSIGNMENT_ROLES):
        frappe.throw(
            _("Only System Manager or IT MANAGER can reassign cases."),
            frappe.PermissionError,
        )

    return user


def get_assignment_rule(doctype, workflow_state):
    """Return the approved assignment mapping for a workflow state."""

    rules = ASSIGNMENT_RULES.get(doctype)

    if not rules:
        frappe.throw(
            _("This request type does not support reassignment.")
        )

    rule = rules.get(workflow_state)

    if not rule:
        frappe.throw(
            _(
                "Reassignment is not allowed in workflow state: {0}"
            ).format(workflow_state)
        )

    return rule


def validate_new_assignee(new_assignee, required_role):
    """Require an enabled, eligible Frappe User."""

    if not new_assignee:
        frappe.throw(_("Please select a new assignee."))

    user = frappe.db.get_value(
        "User",
        new_assignee,
        ["name", "enabled", "full_name", "email"],
        as_dict=True,
    )

    if not user or not user.enabled:
        frappe.throw(
            _("The selected assignee is not an active user.")
        )

    if required_role not in frappe.get_roles(new_assignee):
        frappe.throw(
            _(
                "The selected assignee must have the {0} role."
            ).format(required_role)
        )

    return user


def validate_reassignment_reason(reason):
    """Require a meaningful reassignment reason."""

    reason = (reason or "").strip()

    if not reason:
        frappe.throw(
            _("Reassignment Reason is mandatory.")
        )

    if len(reason) > 1000:
        frappe.throw(
            _("Reassignment Reason must not exceed 1000 characters.")
        )

    return reason


def get_previous_assignee(doc, rule):
    """Resolve assignee from existing fields."""

    fieldname = rule["field"]

    previous = doc.get(fieldname)

    # Older Shared Folder requests may have an email
    # but no implementer_user value.
    if (
        not previous
        and doc.doctype == "SHARED FOLDER REQUEST"
        and fieldname == "implementer_user"
    ):
        previous = doc.get("implementer_email")

    return previous or None


def validate_reassignment_request(
    doctype,
    request_name,
    new_assignee,
    reason,
):
    """Validate a reassignment without modifying the database."""

    reassigned_by = check_reassignment_permission()

    if not request_name:
        frappe.throw(_("Request ID is required."))

    if doctype not in ASSIGNMENT_RULES:
        frappe.throw(
            _("Unsupported request type."),
            frappe.PermissionError,
        )

    if not frappe.db.exists(doctype, request_name):
        frappe.throw(
            _("Request not found."),
            frappe.DoesNotExistError,
        )

    doc = frappe.get_doc(doctype, request_name)

    if doc.docstatus != 1:
        frappe.throw(
            _("Only submitted requests can be reassigned.")
        )

    rule = get_assignment_rule(
        doctype,
        doc.workflow_state,
    )

    assignee = validate_new_assignee(
        new_assignee,
        rule["role"],
    )

    reason = validate_reassignment_reason(reason)

    previous = get_previous_assignee(doc, rule)

    if previous == new_assignee:
        frappe.throw(
            _("The new assignee is already assigned to this request.")
        )

    return {
        "reference_doctype": doctype,
        "reference_name": request_name,
        "workflow_state": doc.workflow_state,
        "assignment_stage": rule["stage"],
        "assignment_field": rule["field"],
        "previous_assignee": previous,
        "new_assignee": assignee.name,
        "new_assignee_name": assignee.full_name,
        "reason": reason,
        "reassigned_by": reassigned_by,
    }


# ============================================================
# ESP CASE REASSIGNMENT - TRANSACTIONAL API V1
# ============================================================

def get_assignee_display_name(user_id):
    """Prefer the employee name recorded in HRMS."""

    employee_name = frappe.db.get_value(
        "Employee",
        {
            "user_id": user_id,
            "status": "Active"
        },
        "employee_name"
    )

    if employee_name:
        return employee_name

    return (
        frappe.db.get_value(
            "User",
            user_id,
            "full_name"
        )
        or user_id
    )


def build_assignment_updates(doc, rule, new_assignee):
    """Build updates for the approved workflow stage."""

    fieldname = rule["field"]

    updates = {
        fieldname: new_assignee
    }

    # Manager reassignment
    if fieldname == "reporting_manager_user":

        updates["manager_name"] = (
            get_assignee_display_name(new_assignee)
        )

        # Existing workflow checks compare this value
        # against frappe.session.user.
        updates["manager_email"] = new_assignee

    # Shared Folder Tech INFRA reassignment
    elif (
        doc.doctype == "SHARED FOLDER REQUEST"
        and fieldname == "implementer_user"
    ):

        updates["implementer_email"] = new_assignee

        updates["implementer_name"] = (
            get_assignee_display_name(new_assignee)
        )

    return updates


def transfer_infra_assignment(doc, new_assignee):
    """
    Transfer Shared Folder implementation ToDo ownership.

    Only manage ToDos created for this implementation task.
    Refuse to alter unrelated open tasks automatically.
    """

    expected_description = (
        "Shared Folder implementation task for "
        + doc.name
    )

    todos = frappe.get_all(
        "ToDo",
        filters={
            "reference_type": doc.doctype,
            "reference_name": doc.name,
            "status": "Open"
        },
        fields=[
            "name",
            "allocated_to",
            "description"
        ]
    )

    for todo in todos:

        if todo.description != expected_description:
            frappe.throw(
                _(
                    "An unrelated open assignment exists for "
                    "this request. Please review it before "
                    "reassigning the Tech INFRA case."
                )
            )

    for todo in todos:

        frappe.db.set_value(
            "ToDo",
            todo.name,
            "status",
            "Closed"
        )

    # An implementation task is required only after
    # the case has entered Implementer INFRA.
    if doc.workflow_state != "Implementer INFRA":
        return

    frappe.get_doc({
        "doctype": "ToDo",
        "allocated_to": new_assignee,
        "assigned_by": frappe.session.user,
        "reference_type": doc.doctype,
        "reference_name": doc.name,
        "description": expected_description,
        "status": "Open"
    }).insert(ignore_permissions=True)


@frappe.whitelist(methods=["POST"])
def reassign_case(
    doctype,
    request_name,
    new_assignee,
    reason
):
    """
    Reassign a VPN or Shared Folder case and create
    permanent reassignment history.

    Only System Manager and IT MANAGER are authorized.

    Assignment and history are written in the same
    database transaction. No workflow transition occurs.
    """

    # --------------------------------------------------------
    # 1. VALIDATE REQUEST AND AUTHORIZATION
    # --------------------------------------------------------

    check_reassignment_permission()

    if doctype not in ASSIGNMENT_RULES:
        frappe.throw(
            _("Unsupported request type."),
            frappe.PermissionError
        )

    if not request_name:
        frappe.throw(_("Request ID is required."))

    # --------------------------------------------------------
    # 2. LOCK REQUEST TO PREVENT CONCURRENT REASSIGNMENT
    # --------------------------------------------------------

    # Doctype is restricted to fixed, trusted identifiers
    # in ASSIGNMENT_RULES above.
    table = "`tab" + doctype + "`"

    rows = frappe.db.sql(
        "SELECT name FROM " + table
        + " WHERE name = %s FOR UPDATE",
        (request_name,),
        as_dict=True
    )

    if not rows:
        frappe.throw(
            _("Request not found."),
            frappe.DoesNotExistError
        )

    # Validate after acquiring the lock so the workflow
    # state and assignee reflect the latest database values.
    details = validate_reassignment_request(
        doctype=doctype,
        request_name=request_name,
        new_assignee=new_assignee,
        reason=reason
    )

    doc = frappe.get_doc(
        doctype,
        request_name
    )

    rule = get_assignment_rule(
        doctype,
        doc.workflow_state
    )

    previous_assignee = details["previous_assignee"]

    if (
        previous_assignee
        and not frappe.db.exists(
            "User",
            previous_assignee
        )
    ):
        frappe.throw(
            _(
                "The previous assignee does not have "
                "a valid User record. Please review "
                "this request before reassignment."
            )
        )

    # --------------------------------------------------------
    # 3. PREPARE ASSIGNMENT UPDATE
    # --------------------------------------------------------

    updates = build_assignment_updates(
        doc,
        rule,
        new_assignee
    )

    # --------------------------------------------------------
    # 4. UPDATE THE REQUEST
    # --------------------------------------------------------

    frappe.db.set_value(
        doctype,
        request_name,
        updates
    )

    # --------------------------------------------------------
    # 5. TRANSFER TECH INFRA TASK
    # --------------------------------------------------------

    if (
        doctype == "SHARED FOLDER REQUEST"
        and rule["field"] == "implementer_user"
    ):

        transfer_infra_assignment(
            doc,
            new_assignee
        )

    # --------------------------------------------------------
    # 6. CREATE REASSIGNMENT HISTORY
    # --------------------------------------------------------

    log = frappe.get_doc({
        "doctype": "ESP Case Reassignment Log",

        "reference_doctype": doctype,
        "reference_name": request_name,

        "workflow_state": doc.workflow_state,
        "assignment_stage": rule["stage"],

        "previous_assignee": previous_assignee,
        "new_assignee": new_assignee,

        "reason": details["reason"],

        "reassigned_by": frappe.session.user,
        "reassigned_on": frappe.utils.now_datetime()
    })

    log.insert(
        ignore_permissions=True
    )

    # Do not manually commit here.
    # Frappe commits the successful POST transaction.
    # Exceptions roll back the request and log together.

    return {
        "success": True,
        "message": "Case reassigned successfully.",
        "request_type": doctype,
        "request_id": request_name,
        "workflow_state": doc.workflow_state,
        "assignment_stage": rule["stage"],
        "previous_assignee": previous_assignee,
        "new_assignee": new_assignee,
        "history_id": log.name
    }


# ============================================================
# ESP REASSIGNMENT DASHBOARD READ APIs V1
# ============================================================

@frappe.whitelist(methods=["GET"])
def get_reassignment_options(doctype, request_name):
    """Return eligible replacement users for an active case."""

    check_reassignment_permission()

    if doctype not in ASSIGNMENT_RULES:
        frappe.throw(
            _("Unsupported request type."),
            frappe.PermissionError
        )

    if not request_name or not frappe.db.exists(
        doctype, request_name
    ):
        frappe.throw(_("Request not found."))

    doc = frappe.get_doc(doctype, request_name)

    if doc.docstatus != 1:
        frappe.throw(
            _("Only submitted requests can be reassigned.")
        )

    rule = get_assignment_rule(
        doctype, doc.workflow_state
    )

    previous = get_previous_assignee(doc, rule)

    role_users = frappe.get_all(
        "Has Role",
        filters={
            "role": rule["role"],
            "parenttype": "User"
        },
        pluck="parent"
    )

    users = []

    for user_id in sorted(set(role_users)):
        user = frappe.db.get_value(
            "User",
            user_id,
            ["name", "full_name", "enabled"],
            as_dict=True
        )

        if not user or not user.enabled:
            continue

        if user.name == previous:
            continue

        users.append({
            "value": user.name,
            "label": (
                (user.full_name or user.name)
                + " (" + user.name + ")"
            )
        })

    return {
        "request_type": doctype,
        "request_id": request_name,
        "workflow_state": doc.workflow_state,
        "assignment_stage": rule["stage"],
        "required_role": rule["role"],
        "current_assignee": previous,
        "current_assignee_name": (
            get_assignee_display_name(previous)
            if previous else "Unassigned"
        ),
        "users": users
    }


@frappe.whitelist(methods=["GET"])
def get_reassignment_history(doctype, request_name):
    """Return reassignment history for an authorized user."""

    check_reassignment_permission()

    if doctype not in ASSIGNMENT_RULES:
        frappe.throw(
            _("Unsupported request type."),
            frappe.PermissionError
        )

    if not request_name or not frappe.db.exists(
        doctype, request_name
    ):
        frappe.throw(_("Request not found."))

    return frappe.get_all(
        "ESP Case Reassignment Log",
        filters={
            "reference_doctype": doctype,
            "reference_name": request_name
        },
        fields=[
            "name",
            "workflow_state",
            "assignment_stage",
            "previous_assignee",
            "new_assignee",
            "reason",
            "reassigned_by",
            "reassigned_on"
        ],
        order_by="reassigned_on desc",
        limit_page_length=100
    )

# END ESP REASSIGNMENT DASHBOARD READ APIs V1
