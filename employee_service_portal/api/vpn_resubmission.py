import frappe
from frappe.model.workflow import apply_workflow


def _get_request(request_name):
    if frappe.session.user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    doc = frappe.get_doc("VPN ACCESS REQUEST", request_name)

    if (
        doc.owner != frappe.session.user
        or doc.requester != frappe.session.user
    ):
        frappe.throw(
            "You are not permitted to modify this request.",
            frappe.PermissionError
        )

    if doc.workflow_state != "Resubmission Required":
        frappe.throw(
            "This request is not awaiting resubmission."
        )

    if doc.docstatus != 1:
        frappe.throw("Invalid request status.")

    doc.check_permission("write")
    return doc


@frappe.whitelist(methods=["POST"])
def save_vpn_resubmission(
    request_name,
    computer_name,
    employee_sn,
    requirements
):
    doc = _get_request(request_name)

    requirements = frappe.parse_json(requirements)

    if not isinstance(requirements, list):
        frappe.throw("Invalid VPN requirements.")

    if not requirements:
        frappe.throw("At least one VPN requirement is required.")

    allowed_fields = (
        "ipurl",
        "port",
        "server_pathdb_name",
        "db_user_id"
    )

    cleaned = []

    for row in requirements:
        if not isinstance(row, dict):
            frappe.throw("Invalid requirement row.")

        if set(row) - set(allowed_fields):
            frappe.throw("Unsupported requirement field.")

        item = {
            field: str(row.get(field) or "").strip()
            for field in allowed_fields
        }

        if not item["ipurl"]:
            frappe.throw("IP / URL is required for every row.")

        cleaned.append(item)

    doc.computer_name = (computer_name or "").strip()
    doc.employee_sn = (employee_sn or "").strip()

    doc.set("table_grdk", [])

    for item in cleaned:
        doc.append("table_grdk", item)

    doc.save()

    return {
        "name": doc.name,
        "workflow_state": doc.workflow_state,
        "message": "VPN changes saved successfully."
    }


@frappe.whitelist(methods=["POST"])
def resubmit_vpn_request(request_name):
    """Resubmit an employee-owned VPN request to IT Processing."""

    from frappe.model.workflow import (
        get_workflow,
        get_transitions,
        has_approval_access,
    )

    doc = _get_request(request_name)

    workflow = get_workflow(doc.doctype)
    transitions = get_transitions(doc, workflow)

    transition = next(
        (
            t for t in transitions
            if t.action == "Resubmit"
            and t.next_state == "IT Processing"
        ),
        None
    )

    if not transition or not has_approval_access(
        frappe.session.user, doc, transition
    ):
        frappe.throw(
            "You are not authorized to resubmit this VPN request.",
            frappe.PermissionError
        )

    # Preserve Frappe workflow validation and document hooks.
    # Both workflow states have docstatus = 1.
    doc.workflow_state = "IT Processing"

    # The requester has Write permission but not Submit permission.
    # Ownership, status, and workflow authorization were checked above.
    doc.flags.ignore_permissions = True

    try:
        doc.save()
    finally:
        doc.flags.ignore_permissions = False

    doc.add_comment("Workflow", "IT Processing")

    return {
        "name": doc.name,
        "workflow_state": doc.workflow_state,
        "message": "VPN request resubmitted successfully."
    }
