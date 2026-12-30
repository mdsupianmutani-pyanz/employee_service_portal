
import frappe


@frappe.whitelist(methods=["GET"])
def get_pending_vpn_approvals():
    """
    Return pending VPN Access Requests assigned to the
    currently logged-in reporting manager.
    """

    current_user = frappe.session.user

    # Authentication
    if current_user == "Guest":
        frappe.throw(
            "Please log in to continue.",
            frappe.PermissionError
        )

    # Role authorization
    if "MANAGER" not in frappe.get_roles(current_user):
        frappe.throw(
            "You do not have permission to access Manager Approvals.",
            frappe.PermissionError
        )

    # Retrieve only requests assigned to this manager
    requests = frappe.get_all(
        "VPN ACCESS REQUEST",
        filters={
            "reporting_manager_user": current_user,
            "workflow_state": "Submitted"
        },
        fields=[
            "name",
            "employee_name",
            "employee_department",
            "workflow_state",
            "creation"
        ],
        order_by="creation desc",
        limit_page_length=100
    )

    return {
        "total": len(requests),
        "requests": requests
    }

@frappe.whitelist(methods=["GET"])
def get_vpn_request_details(request_name):
    """
    Return VPN request details for the assigned reporting manager.
    Only requests awaiting manager approval are accessible.
    """

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw(
            "Please log in to continue.",
            frappe.PermissionError
        )

    if "MANAGER" not in frappe.get_roles(current_user):
        frappe.throw(
            "You do not have permission to review VPN requests.",
            frappe.PermissionError
        )

    if not frappe.db.exists("VPN ACCESS REQUEST", request_name):
        frappe.throw("VPN Access Request not found.")

    doc = frappe.get_doc("VPN ACCESS REQUEST", request_name)

    if doc.reporting_manager_user != current_user:
        frappe.throw(
            "This VPN request is not assigned to you.",
            frappe.PermissionError
        )

    if doc.workflow_state != "Submitted":
        frappe.throw(
            "This VPN request is no longer awaiting manager approval."
        )

    doc.check_permission("read")

    return {
        "name": doc.name,
        "employee_name": doc.employee_name,
        "employee_email": doc.employee_email,
        "employee_contact": doc.employee_contact,
        "employee_department": doc.employee_department,
        "employee_vpn_account": doc.employee_vpn_account,
        "computer_name": doc.computer_name,
        "employee_sn": doc.employee_sn,
        "employee_vpn_purpose": doc.employee_vpn_purpose,
        "start_date": doc.start_date,
        "end_date": doc.end_date,
        "manager_name": doc.manager_name,
        "manager_email": doc.manager_email,
        "workflow_state": doc.workflow_state,
        "creation": doc.creation
    }

@frappe.whitelist(methods=["POST"])
def process_vpn_approval(request_name, action, remarks=None):
    from frappe.model.workflow import apply_workflow
    from frappe.utils import now_datetime

    user = frappe.session.user

    if user == "Guest" or "MANAGER" not in frappe.get_roles(user):
        frappe.throw("Not permitted.", frappe.PermissionError)

    if action not in ("Approve", "Reject"):
        frappe.throw("Invalid approval action.")

    doc = frappe.get_doc("VPN ACCESS REQUEST", request_name)

    if doc.reporting_manager_user != user:
        frappe.throw("Request not assigned to you.", frappe.PermissionError)

    if doc.workflow_state != "Submitted":
        frappe.throw("Request is no longer pending approval.")

    doc.check_permission("write")

    doc.manager_remarks = remarks or ""
    doc.manager_approval_date = now_datetime()

    # Save manager details before applying the existing workflow.
    doc.save()

    updated_doc = apply_workflow(doc, action)

    return {
        "name": updated_doc.name,
        "workflow_state": updated_doc.workflow_state,
        "message": "VPN request " + action.lower() + "d successfully."
    }
