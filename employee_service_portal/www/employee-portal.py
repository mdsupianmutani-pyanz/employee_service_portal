import frappe

no_cache = 1

def get_context(context):
    context.title = 'Employee Service Portal'
    context.full_width = 1
    context.show_sidebar = 0
    # ============================================================
    # EMPLOYEE SERVICE PORTAL
    # Authentication, Authorization and Employee Information
    # ============================================================

    current_user = frappe.session.user

    # ------------------------------------------------------------
    # 1. BLOCK UNAUTHENTICATED USERS
    # ------------------------------------------------------------

    if current_user == "Guest":
        frappe.throw(
            "Please log in to access the Employee Service Portal.",
            frappe.PermissionError
        )


    # ------------------------------------------------------------
    # 2. CHECK AUTHORIZED ROLES
    # ------------------------------------------------------------

    allowed_roles = [
        "Employee Portal User",
        "Employee",
        "MANAGER",
        "IT MANAGER",
        "Tech INFRA",
        "System Manager"
    ]

    if current_user != "Administrator":

        user_roles = frappe.get_all(
            "Has Role",
            filters={
                "parent": current_user,
                "parenttype": "User"
            },
            pluck="role"
        )

        has_access = False

        for role in user_roles:
            if role in allowed_roles:
                has_access = True
                break

        if not has_access:
            frappe.throw(
                "You do not have permission to access the Employee Service Portal.",
                frappe.PermissionError
            )


    # ------------------------------------------------------------
    # 3. GET LOGGED-IN EMPLOYEE DETAILS
    # ------------------------------------------------------------

    employee = frappe.db.get_value(
        "Employee",
        {
            "user_id": current_user,
            "status": "Active"
        },
        [
            "employee_name",
            "department",
            "user_id",
            "cell_number"
        ],
        as_dict=True
    )


    # ------------------------------------------------------------
    # 4. PASS EMPLOYEE DETAILS TO WEB PAGE
    # ------------------------------------------------------------

    context.employee_name = (
        employee.employee_name
        if employee
        else "Administrator"
        if current_user == "Administrator"
        else "Employee"
    )

    context.employee_department = (
        employee.department
        if employee and employee.department
        else "Not Assigned"
    )

    context.employee_email = (
        employee.user_id
        if employee and employee.user_id
        else current_user
    )

    context.employee_contact = (
        employee.cell_number
        if employee and employee.cell_number
        else "Not Available"
    )

    # ESP IT MANAGER SIDEBAR LINK V1
    # Compatible with Frappe v16 safe_exec

    it_manager_roles = frappe.get_all(
        "Has Role",
        filters={
            "parent": frappe.session.user,
            "parenttype": "User",
            "role": "IT MANAGER"
        },
        pluck="role"
    )

    context.esp_can_view_it_dashboard = (
        frappe.session.user == "Administrator"
        or bool(it_manager_roles)
    )
