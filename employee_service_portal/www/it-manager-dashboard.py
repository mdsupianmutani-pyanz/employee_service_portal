import frappe

no_cache = 1

def get_context(context):
    context.title = 'IT Manager Dashboard'
    context.full_width = 1
    context.show_sidebar = 0

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw(
            "Please log in to access the IT Manager Dashboard.",
            frappe.PermissionError
        )

    if current_user != "Administrator":

        user_roles = frappe.get_all(
            "Has Role",
            filters={
                "parent": current_user,
                "parenttype": "User"
            },
            pluck="role"
        )

        if "IT MANAGER" not in user_roles:
            frappe.throw(
                "You do not have permission to access the IT Manager Dashboard.",
                frappe.PermissionError
            )

    context.page_title = "IT Manager Dashboard"
