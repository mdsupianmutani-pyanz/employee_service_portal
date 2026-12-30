
import frappe


def get_permission_query_conditions(user=None):
    """
    Restrict VPN ACCESS REQUEST records based on the logged-in user's role.

    Employee / Employee Portal User:
        Can see their own requests.

    MANAGER:
        Can see requests assigned to them as Reporting Manager.

    IT MANAGER:
        Can see assigned requests and unassigned requests
        awaiting IT Manager processing.

    System Manager / Administrator:
        Can see all requests.
    """

    user = user or frappe.session.user

    if user == "Administrator":
        return None

    roles = set(frappe.get_roles(user))

    if "System Manager" in roles:
        return None

    conditions = []

    # Employee or website-only portal user: own requests.
    if roles.intersection({"Employee", "Employee Portal User"}):
        conditions.append(
            f"`tabVPN ACCESS REQUEST`.`requester` = {frappe.db.escape(user)}"
        )

    # Reporting Manager: assigned requests.
    if "MANAGER" in roles:
        conditions.append(
            f"`tabVPN ACCESS REQUEST`.`reporting_manager_user` = {frappe.db.escape(user)}"
        )

    # IT Manager: assigned or awaiting assignment.
    if "IT MANAGER" in roles:
        conditions.append(
            "("
            f"`tabVPN ACCESS REQUEST`.`it_manager_user` = {frappe.db.escape(user)}"
            " OR "
            "("
            "`tabVPN ACCESS REQUEST`.`workflow_state` = 'Manager Approved'"
            " AND "
            "(`tabVPN ACCESS REQUEST`.`it_manager_user` IS NULL"
            " OR `tabVPN ACCESS REQUEST`.`it_manager_user` = '')"
            ")"
            ")"
        )

    if not conditions:
        return "1=0"

    return "(" + " OR ".join(conditions) + ")"


def has_permission(doc, user=None, permission_type=None):
    """
    Protect individual VPN ACCESS REQUEST documents.

    Employee and website-only portal users can access
    their own requests.

    Manager and IT Manager access remains restricted
    to their assigned workflow responsibilities.
    """

    user = user or frappe.session.user

    if user == "Administrator":
        return True

    roles = set(frappe.get_roles(user))

    if "System Manager" in roles:
        return True

    # Requester: existing employees and website-only users.
    if roles.intersection({"Employee", "Employee Portal User"}):
        if doc.requester == user:
            return True

    # Reporting Manager.
    if "MANAGER" in roles:
        if doc.reporting_manager_user == user:
            return True

    # IT Manager.
    if "IT MANAGER" in roles:
        if doc.it_manager_user == user:
            return True

        if (
            doc.workflow_state == "Manager Approved"
            and not doc.it_manager_user
        ):
            return True

    # Deny all other access.
    return False
