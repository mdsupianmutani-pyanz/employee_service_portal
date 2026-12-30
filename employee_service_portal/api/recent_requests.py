import frappe


@frappe.whitelist()
def get_my_recent_requests(limit=5):
    """Return the logged-in user's recent requests across portal services."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")

    try:
        limit = int(limit)
    except (TypeError, ValueError):
        limit = 5

    if limit < 1:
        limit = 5

    if limit > 20:
        limit = 20

    requests = []


    # ---------------------------------------------------------
    # VPN Access Requests
    # ---------------------------------------------------------

    vpn_requests = frappe.get_all(
        "VPN ACCESS REQUEST",
        filters={
            "requester": current_user
        },
        fields=[
            "name",
            "workflow_state",
            "creation",
            "modified"
        ],
        order_by="creation desc",
        limit_page_length=limit
    )

    for row in vpn_requests:

        requests.append({
            "request_type": "VPN Access Request",
            "doctype": "VPN ACCESS REQUEST",
            "name": row.name,
            "status": row.workflow_state or "",
            "creation": row.creation,
            "modified": row.modified
        })


    # ---------------------------------------------------------
    # Meeting Room Bookings
    # ---------------------------------------------------------

    meeting_requests = frappe.get_all(
        "MEETING ROOM BOOKING",
        filters={
            "requester": current_user
        },
        fields=[
            "name",
            "meeting_title",
            "meeting_room",
            "status",
            "creation",
            "modified"
        ],
        order_by="creation desc",
        limit_page_length=limit
    )

    for row in meeting_requests:

        request_type = "Meeting Room Booking"

        if row.meeting_title:

            request_type = (
                "Meeting Room Booking - "
                + str(row.meeting_title)
            )

        requests.append({
            "request_type": request_type,
            "doctype": "MEETING ROOM BOOKING",
            "name": row.name,
            "status": row.status or "",
            "creation": row.creation,
            "modified": row.modified
        })


    # ---------------------------------------------------------
    # Shared Folder Requests
    # ---------------------------------------------------------

    shared_folder_requests = frappe.get_all(
        "SHARED FOLDER REQUEST",
        filters={
            "requester": current_user
        },
        fields=[
            "name",
            "folder_category",
            "workflow_state",
            "request_date",
            "creation",
            "modified"
        ],
        order_by="creation desc",
        limit_page_length=limit
    )

    for row in shared_folder_requests:

        request_type = "Shared Folder Request"

        if row.folder_category:

            request_type = (
                "Shared Folder Request - "
                + str(row.folder_category)
            )

        requests.append({
            "request_type": request_type,
            "doctype": "SHARED FOLDER REQUEST",
            "name": row.name,
            "status": row.workflow_state or "",
            "creation": row.creation,
            "modified": row.modified
        })


    # ---------------------------------------------------------
    # Combine all services and return newest first
    # ---------------------------------------------------------

    requests.sort(
        key=lambda row: row.get("creation"),
        reverse=True
    )

    return requests[:limit]
