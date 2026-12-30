import frappe

from employee_service_portal.services.registry import get_enabled_services


@frappe.whitelist(methods=["GET"])
def get_my_approval_queues():
    user = frappe.session.user

    if user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    roles = set(frappe.get_roles(user))
    queues = []

    for service_key, config in get_enabled_services().items():
        doctype = config["doctype"]

        if not config.get("workflow_field"):
            continue

        workflow_name = frappe.db.get_value(
            "Workflow",
            {"document_type": doctype, "is_active": 1},
            "name"
        )

        if not workflow_name:
            continue

        workflow = frappe.get_doc("Workflow", workflow_name)
        state_field = workflow.workflow_state_field

        for role in config.get("approval_roles", []):
            if role not in roles:
                continue

            assignment_field = config.get(
                "assignment_fields", {}
            ).get(role)

            if not assignment_field:
                continue

            states = sorted({
                t.state
                for t in workflow.transitions
                if t.allowed == role
            })

            if not states:
                continue

            requests = frappe.get_list(
                doctype,
                filters={
                    state_field: ["in", states]
                },
                fields=[
                    "name",
                    state_field,
                    assignment_field
                ],
                limit_page_length=100
            )

            permitted = []

            for request in requests:
                assigned_user = request.get(assignment_field)

                if role == "MANAGER":
                    if assigned_user != user:
                        continue
                elif assigned_user and assigned_user != user:
                    continue

                permitted.append({
                    "name": request.name,
                    "workflow_state": request.get(state_field),
                    "assigned_user": assigned_user
                })

            queues.append({
                "service": service_key,
                "title": config["title"],
                "doctype": doctype,
                "role": role,
                "total": len(permitted),
                "requests": permitted
            })

    return queues

@frappe.whitelist(methods=["GET"])
def get_approval_details(service_key, request_name, role):
    user = frappe.session.user

    if user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    services = get_enabled_services()
    config = services.get(service_key)

    if not config or not config.get("workflow_field"):
        frappe.throw("Invalid service.")

    if role not in frappe.get_roles(user):
        frappe.throw("Role not permitted.", frappe.PermissionError)

    if role not in config.get("approval_roles", []):
        frappe.throw("Approval role not configured.", frappe.PermissionError)

    assignment_field = config.get(
        "assignment_fields", {}
    ).get(role)

    if not assignment_field:
        frappe.throw("Assignment field not configured.")

    doctype = config["doctype"]
    doc = frappe.get_doc(doctype, request_name)
    doc.check_permission("read")

    workflow_name = frappe.db.get_value(
        "Workflow",
        {"document_type": doctype, "is_active": 1},
        "name"
    )

    if not workflow_name:
        frappe.throw("No active workflow.")

    workflow = frappe.get_doc("Workflow", workflow_name)
    state_field = workflow.workflow_state_field
    state = doc.get(state_field)

    allowed_states = {
        transition.state
        for transition in workflow.transitions
        if transition.allowed == role
    }

    if state not in allowed_states:
        frappe.throw("Request is not awaiting this role.")

    assigned_user = doc.get(assignment_field)

    if role == "MANAGER":
        if assigned_user != user:
            frappe.throw("Request not assigned to you.", frappe.PermissionError)
    elif assigned_user and assigned_user != user:
        frappe.throw("Request assigned to another user.", frappe.PermissionError)

    # Explicitly allowed request fields for approval review
    detail_fields = {
        "VPN ACCESS REQUEST": [
            ("employee_contact", "Employee Contact"),
            ("access_datetime", "Request Date"),
            ("employee_vpn_account", "VPN Account"),
            ("computer_name", "Computer Name"),
            ("employee_sn", "PC/Laptop Serial Number"),
            ("employee_vpn_purpose", "Purpose of VPN Request"),
            ("start_date", "Start Date"),
            ("end_date", "End Date"),
            ("manager_approval_date", "Manager Approval Date"),
            ("manager_remarks", "Manager Remarks"),
            ("it_manager_remarks", "IT Manager Remarks")
        ],
        "SHARED FOLDER REQUEST": [
            ("employee_contact", "Employee Contact"),
            ("request_date", "Request Date"),
            ("folder_category", "Folder Category"),
            ("reason_for_access", "Reason for Access"),
            ("it_manager_remarks", "IT Manager Remarks"),
            ("infra_remarks", "INFRA Remarks")
        ]
    }

    table_config = {
        "VPN ACCESS REQUEST": {
            "field": "table_grdk",
            "title": "VPN Access Requirements",
            "columns": [
                ("ipurl", "IP/URL"),
                ("port", "Port"),
                ("server_pathdb_name", "Server Path/DB Name"),
                ("db_user_id", "DB User ID")
            ]
        },
        "SHARED FOLDER REQUEST": {
            "field": "table_list",
            "title": "Authorized Folder Users",
            "columns": [
                ("folder_name", "Folder Name"),
                ("company_email", "Company Email"),
                ("permission", "Permission")
            ]
        }
    }

    details = [
        {
            "label": label,
            "value": str(doc.get(fieldname) or "")
        }
        for fieldname, label in detail_fields.get(doctype, [])
    ]

    table = table_config.get(doctype)
    child_table = None

    if table:
        child_table = {
            "title": table["title"],
            "columns": [
                {"fieldname": field, "label": label}
                for field, label in table["columns"]
            ],
            "rows": [
                {
                    field: str(row.get(field) or "")
                    for field, _ in table["columns"]
                }
                for row in (doc.get(table["field"]) or [])
            ]
        }

    return {
        "service": config["title"],
        "doctype": doctype,
        "name": doc.name,
        "role": role,
        "workflow_state": state,
        "employee_name": doc.get("employee_name"),
        "employee_department": doc.get("employee_department"),
        "employee_email": doc.get("employee_email"),
        "manager_name": doc.get("manager_name"),
        "requester": doc.get("requester"),
        "details": details,
        "child_table": child_table
    }

@frappe.whitelist(methods=["POST"])
def process_shared_folder_action(request_name, role, action, remarks=None):
    from frappe.model.workflow import apply_workflow
    from frappe.utils import now_datetime

    user = frappe.session.user

    if user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    if role not in frappe.get_roles(user):
        frappe.throw("Role not permitted.", frappe.PermissionError)

    allowed = {
        ("MANAGER", "Submitted"): ["Approve", "Reject"],
        ("IT MANAGER", "IT Processing"): [
            "Approve", "Reject", "Request Resubmission"
        ],
        ("Tech INFRA", "IT Manager Approve"): ["Claim"],
        ("Tech INFRA", "Implementer INFRA"): ["Complete"]
    }

    doc = frappe.get_doc("SHARED FOLDER REQUEST", request_name)
    doc.check_permission("write")

    state = doc.workflow_state

    if action not in allowed.get((role, state), []):
        frappe.throw("Action not permitted for this workflow state.")

    # Reporting Manager
    if role == "MANAGER":
        if doc.reporting_manager_user != user:
            frappe.throw(
                "Request not assigned to you.",
                frappe.PermissionError
            )

    # IT Manager
    elif role == "IT MANAGER":
        if doc.it_manager_user and doc.it_manager_user != user:
            frappe.throw(
                "Request assigned to another IT Manager.",
                frappe.PermissionError
            )

        if not doc.it_manager_user:
            doc.it_manager_user = user
            doc.it_manager_approval_date = now_datetime()

        doc.it_manager_remarks = remarks or ""

    # Tech INFRA
    elif role == "Tech INFRA":
        if doc.implementer_user and doc.implementer_user != user:
            frappe.throw(
                "Request assigned to another implementer.",
                frappe.PermissionError
            )

        if action == "Claim":
            if not doc.implementer_user:
                doc.implementer_user = user
                doc.implementer_name = frappe.db.get_value(
                    "User", user, "full_name"
                ) or user
                doc.implementer_email = user
                doc.implement_date = now_datetime()

        elif action == "Complete":
            if doc.implementer_user != user:
                frappe.throw(
                    "Only the assigned implementer can complete this request.",
                    frappe.PermissionError
                )

            infra_remarks = (remarks or "").strip()

            if not infra_remarks:
                frappe.throw(
                    "INFRA REMARKS is mandatory before completing "
                    "this Shared Folder Request."
                )

            doc.infra_remarks = infra_remarks

    # Save assignment and remarks before workflow transition
    doc.save()

    updated = apply_workflow(doc, action)

    return {
        "name": updated.name,
        "workflow_state": updated.workflow_state,
        "action": action
    }
