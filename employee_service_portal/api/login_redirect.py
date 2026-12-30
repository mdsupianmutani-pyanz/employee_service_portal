
import frappe


def redirect_employee_portal_user():
    """Direct ESP Website Users to the Employee Service Portal."""

    user = frappe.session.user

    if user == "Guest":
        return

    if frappe.db.get_value("User", user, "user_type") != "Website User":
        return

    if "Employee Portal User" not in frappe.get_roles(user):
        return

    frappe.cache.hset(
        "redirect_after_login",
        user,
        "/employee-portal"
    )
