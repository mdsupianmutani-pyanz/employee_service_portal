import frappe
from frappe.model.workflow import apply_workflow
from frappe.utils import now_datetime


@frappe.whitelist(methods=["POST"])
def process_vpn_it_action(request_name, action, remarks=None):
    user = frappe.session.user

    if user == "Guest" or "IT MANAGER" not in frappe.get_roles(user):
        frappe.throw("IT Manager access required.", frappe.PermissionError)

    allowed_actions = {
        "Start Implementation": "Manager Approved",
        "Complete": "IT Processing",
        "Request Resubmission": "IT Processing",
        "Reject": "IT Processing"
    }

    if action not in allowed_actions:
        frappe.throw("Invalid IT Manager action.")

    doc = frappe.get_doc("VPN ACCESS REQUEST", request_name)
    doc.check_permission("write")

    if doc.workflow_state != allowed_actions[action]:
        frappe.throw("This action is not available for the current workflow state.")

    if doc.it_manager_user and doc.it_manager_user != user:
        frappe.throw("Request assigned to another IT Manager.", frappe.PermissionError)

    # Assign IT Manager when implementation starts.
    if action == "Start Implementation":
        if not doc.it_manager_user:
            doc.it_manager_user = user
            doc.it_manager_approval_date = now_datetime()
    else:
        if doc.it_manager_user != user:
            frappe.throw("Only the assigned IT Manager can process this request.", frappe.PermissionError)

        doc.it_manager_remarks = remarks or ""

    doc.save()
    updated = apply_workflow(doc, action)

    return {
        "name": updated.name,
        "workflow_state": updated.workflow_state
    }

@frappe.whitelist(methods=["GET"])
def get_pending_it_requests():
    user = frappe.session.user

    if user == "Guest" or "IT MANAGER" not in frappe.get_roles(user):
        frappe.throw(
            "IT Manager access required.",
            frappe.PermissionError
        )

    requests = frappe.get_all(
        "VPN ACCESS REQUEST",
        filters={
            "workflow_state": [
                "in", ["Manager Approved", "IT Processing"]
            ]
        },
        or_filters=[
            ["it_manager_user", "is", "not set"],
            ["it_manager_user", "=", user]
        ],
        fields=[
            "name",
            "employee_name",
            "employee_department",
            "workflow_state",
            "it_manager_user",
            "creation"
        ],
        order_by="creation desc",
        limit_page_length=100
    )

    return {
        "total": len(requests),
        "requests": requests
    }
