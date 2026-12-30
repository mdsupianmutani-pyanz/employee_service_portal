import frappe
from frappe.model.workflow import (
    get_workflow,
    get_transitions,
    has_approval_access,
)


def _get_request(request_name):
    """Validate requester access to an SFR awaiting resubmission."""

    if frappe.session.user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    if not request_name:
        frappe.throw("SFR Request ID is required.")

    doc = frappe.get_doc("SHARED FOLDER REQUEST", request_name)

    if (
        doc.owner != frappe.session.user
        or doc.get("requester") != frappe.session.user
    ):
        frappe.throw(
            "You are not permitted to edit this request.",
            frappe.PermissionError
        )

    if (
        doc.workflow_state != "Resubmission Required"
        or doc.docstatus != 1
    ):
        frappe.throw(
            "This Shared Folder Request is not available for editing."
        )

    doc.check_permission("write")

    return doc


@frappe.whitelist(methods=["POST"])
def save_sfr_resubmission(request_name, authorized_users=None):
    """Save existing Authorized Folder Users rows."""

    import json

    doc = _get_request(request_name)

    if isinstance(authorized_users, str):
        try:
            authorized_users = json.loads(authorized_users)
        except (ValueError, TypeError):
            frappe.throw("Invalid Authorized Folder Users data.")

    if not isinstance(authorized_users, list):
        frappe.throw("Authorized Folder Users must be a list.")

    existing_rows = {
        row.name: row
        for row in doc.table_list
    }

    if len(authorized_users) != len(existing_rows):
        frappe.throw(
            "Authorized Folder Users row count does not match."
        )

    submitted_names = set()

    allowed_fields = (
        "folder_name",
        "company_email",
        "permission",
    )

    permission_options = [
        option.strip()
        for option in (
            frappe.get_meta("Shared Folder Requirement")
            .get_field("permission")
            .options or ""
        ).splitlines()
        if option.strip()
    ]

    for item in authorized_users:

        if not isinstance(item, dict):
            frappe.throw("Invalid Authorized Folder Users row.")

        row_name = item.get("name")

        if (
            not isinstance(row_name, str)
            or row_name not in existing_rows
            or row_name in submitted_names
        ):
            frappe.throw(
                "Invalid or duplicate Authorized Folder Users row."
            )

        submitted_names.add(row_name)
        row = existing_rows[row_name]

        for fieldname in allowed_fields:
            if fieldname not in item:
                continue

            value = item[fieldname]

            if value is not None and not isinstance(value, str):
                frappe.throw(
                    "Invalid Authorized Folder Users field value."
                )

            value = value or ""

            if (
                fieldname == "permission"
                and value
                and value not in permission_options
            ):
                frappe.throw("Invalid folder permission selected.")

            row.set(fieldname, value)

    # Submitted document: permission checks already completed.
    doc.flags.ignore_permissions = True

    try:
        doc.save()
    finally:
        doc.flags.ignore_permissions = False

    return {
        "success": True,
        "message": "Shared Folder Request changes saved successfully.",
        "name": doc.name,
        "workflow_state": doc.workflow_state,
        "authorized_users": [
            {
                "name": row.name,
                "folder_name": row.folder_name,
                "company_email": row.company_email,
                "permission": row.permission,
            }
            for row in doc.table_list
        ],
    }


@frappe.whitelist(methods=["POST"])
def resubmit_sfr_request(request_name):
    """Resubmit an employee-owned SFR to IT Processing."""

    doc = _get_request(request_name)

    workflow = get_workflow(doc.doctype)
    transitions = get_transitions(doc, workflow)

    transition = next(
        (
            item
            for item in transitions
            if (
                item.action == "Resubmit"
                and item.next_state == "IT Processing"
            )
        ),
        None,
    )

    if (
        not transition
        or not has_approval_access(
            frappe.session.user, doc, transition
        )
    ):
        frappe.throw(
            "You are not authorized to resubmit this request.",
            frappe.PermissionError
        )

    doc.workflow_state = "IT Processing"

    doc.flags.ignore_permissions = True

    try:
        doc.save()
    finally:
        doc.flags.ignore_permissions = False

    doc.add_comment("Workflow", "IT Processing")

    return {
        "success": True,
        "name": doc.name,
        "workflow_state": doc.workflow_state,
        "message": "Shared Folder Request resubmitted successfully.",
    }
