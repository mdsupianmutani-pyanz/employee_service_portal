import json

import frappe

from frappe.model.workflow import apply_workflow
from frappe.website.doctype.web_form.web_form import (
    accept as original_accept,
)
from frappe.rate_limiter import rate_limit


VPN_WEB_FORM = "vpn-access-request-form"


@frappe.whitelist(methods=["POST", "PUT"], allow_guest=True)
@rate_limit(key="web_form", limit=10, seconds=60)
def accept(web_form, data, web_form_request_key=None):
    """
    Preserve standard Web Form behavior for other forms.

    For the VPN Web Form:
    - Require an authenticated active employee.
    - Allow creation only.
    - Use Frappe's standard Web Form validation.
    - Apply the existing Submit workflow action.
    """

    # Preserve standard behavior for unrelated Web Forms.
    if web_form != VPN_WEB_FORM:
        return original_accept(
            web_form=web_form,
            data=data,
            web_form_request_key=web_form_request_key,
        )

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw(
            "Please log in to submit a VPN Access Request.",
            frappe.PermissionError,
        )

    # Parse incoming data before creating a document.
    if isinstance(data, str):
        data = json.loads(data)

    if not isinstance(data, dict):
        frappe.throw("Invalid VPN Access Request data.")

    # This endpoint must not modify existing VPN requests.
    if data.get("name"):
        frappe.throw(
            "Existing VPN Access Requests cannot be submitted "
            "through this form.",
            frappe.PermissionError,
        )

    # Validate employee identity using HRMS.
    employee = frappe.db.get_value(
        "Employee",
        {
            "user_id": current_user,
            "status": "Active",
        },
        "name",
    )

    if not employee:
        frappe.throw(
            "No active Employee record is linked to your login account."
        )

    # Preserve standard Web Form validation and insertion.
    doc = original_accept(
        web_form=web_form,
        data=json.dumps(data),
        web_form_request_key=web_form_request_key,
    )

    # Confirm the document belongs to the logged-in employee.
    if (
        doc.owner != current_user
        or doc.requester != current_user
    ):
        frappe.throw(
            "You are not permitted to submit this VPN Access Request.",
            frappe.PermissionError,
        )

    # Only Draft documents can enter the Submit transition.
    if doc.docstatus != 0:
        frappe.throw(
            "VPN Access Request is not in Draft status."
        )

    # Execute the existing workflow transition.
    submitted_doc = apply_workflow(doc, "Submit")

    # Verify submission completed synchronously.
    if submitted_doc.docstatus != 1:
        frappe.throw(
            "VPN Access Request submission was not completed."
        )

    return submitted_doc
