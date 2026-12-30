import frappe


@frappe.whitelist()
def get_employee_vpn_details():
    """Return the logged-in employee's details and reporting manager."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")

    # Find the Employee record linked to the logged-in user
    employee_name = frappe.db.get_value(
        "Employee",
        {"user_id": current_user},
        "name"
    )

    if not employee_name:
        frappe.throw(
            "No Employee record is linked to your login account."
        )

    # Retrieve employee details
    employee = frappe.db.get_value(
        "Employee",
        employee_name,
        [
            "name",
            "employee_name",
            "user_id",
            "cell_number",
            "department",
            "status",
            "reports_to"
        ],
        as_dict=True
    )

    if not employee:
        frappe.throw("Employee record could not be retrieved.")

    if employee.status != "Active":
        frappe.throw("Your Employee record is not active.")

    if not employee.reports_to:
        frappe.throw(
            "Your Employee record has no Reporting Manager assigned."
        )

    # Retrieve reporting manager details
    manager = frappe.db.get_value(
        "Employee",
        employee.reports_to,
        [
            "employee_name",
            "user_id"
        ],
        as_dict=True
    )

    if not manager or not manager.user_id:
        frappe.throw(
            "Your Reporting Manager has no linked Frappe User account."
        )

    # Return only the fields required by the VPN request form
    return {
        "requester": current_user,
        "employee_name": employee.employee_name,
        "employee_email": employee.user_id,
        "employee_contact": employee.cell_number,
        "employee_department": employee.department,
        "reporting_manager_user": manager.user_id,
        "manager_name": manager.employee_name,
        "manager_email": manager.user_id
    }


@frappe.whitelist(methods=["POST"])
def assign_it_manager(docname):
    """Automatically assign the logged-in IT Manager to a VPN request."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")

    # Verify IT Manager role
    if "IT MANAGER" not in frappe.get_roles(current_user):
        frappe.throw(
            "Only an IT Manager can access this function."
        )

    # Retrieve VPN request
    doc = frappe.get_doc("VPN ACCESS REQUEST", docname)

    # Verify write permission
    doc.check_permission("write")

    # Only assign requests awaiting IT Manager processing
    if doc.workflow_state != "Manager Approved":
        frappe.throw(
            "This request is not awaiting IT Manager processing."
        )

    # Prevent another IT Manager from taking an existing assignment
    if doc.it_manager_user:

        if doc.it_manager_user != current_user:
            frappe.throw(
                "This request has already been assigned to another IT Manager."
            )

        return {
            "it_manager_user": doc.it_manager_user,
            "it_manager_approval_date": doc.it_manager_approval_date
        }

    # Assign the logged-in IT Manager
    claim_datetime = frappe.utils.now_datetime()

    doc.db_set({
        "it_manager_user": current_user,
        "it_manager_approval_date": claim_datetime
    })

    return {
        "it_manager_user": current_user,
        "it_manager_approval_date": claim_datetime
    }

