
import frappe
from frappe.model.workflow import apply_workflow


@frappe.whitelist(methods=["POST"])
def submit_shared_folder_request(request_name):
    """Submit an employee's own Shared Folder Web Form request."""

    user = frappe.session.user

    if user == "Guest":
        frappe.throw("Please log in.", frappe.PermissionError)

    # Allow both existing employees and website-only portal users.
    roles = set(frappe.get_roles(user))

    if not roles.intersection({"Employee", "Employee Portal User"}):
        frappe.throw(
            "Employee or Employee Portal User role is required.",
            frappe.PermissionError
        )

    doc = frappe.get_doc("SHARED FOLDER REQUEST", request_name)

    # Employees can submit only their own requests.
    if doc.requester != user:
        frappe.throw(
            "You cannot submit another employee's request.",
            frappe.PermissionError
        )

    # Avoid submitting an already-submitted request.
    if doc.workflow_state == "Submitted" and doc.docstatus == 1:
        return {
            "name": doc.name,
            "workflow_state": doc.workflow_state
        }

    if doc.workflow_state != "DRAFT" or doc.docstatus != 0:
        frappe.throw(
            "This request is not in DRAFT state."
        )

    # Apply the existing workflow.
    # Both roles now have the Submit transition configured.
    doc = apply_workflow(doc, "Submit")

    return {
        "name": doc.name,
        "workflow_state": doc.workflow_state
    }
