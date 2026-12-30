
"""Notifications for workflow updates after submission."""

import frappe
from frappe.email.doctype.notification.notification import evaluate_alert


def notify_after_submit(doc, method=None):
    """Evaluate Save notifications when a submitted workflow changes."""

    if doc.docstatus != 1:
        return

    if (
        frappe.flags.in_import
        or frappe.flags.in_patch
        or frappe.flags.in_install
        or frappe.flags.mute_emails
    ):
        return

    before = doc.get_doc_before_save()

    if not before:
        return

    if before.workflow_state == doc.workflow_state:
        return

    notifications = frappe.get_all(
        "Notification",
        filters={
            "enabled": 1,
            "document_type": doc.doctype,
            "event": "Save"
        },
        pluck="name"
    )

    if doc.flags.notifications_executed is None:
        doc.flags.notifications_executed = []

    for name in notifications:
        if name in doc.flags.notifications_executed:
            continue

        evaluate_alert(doc, name, "Save")
        doc.flags.notifications_executed.append(name)
