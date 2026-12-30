import frappe


@frappe.whitelist()
def get_my_request_counts():
    """Return request counts across Employee Service Portal services."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")


    # ---------------------------------------------------------
    # VPN Access Requests
    # ---------------------------------------------------------

    vpn_total = frappe.db.count(
        "VPN ACCESS REQUEST",
        {
            "requester": current_user
        }
    )

    vpn_pending = frappe.db.count(
        "VPN ACCESS REQUEST",
        {
            "requester": current_user,
            "workflow_state": "Submitted"
        }
    )

    vpn_in_progress = frappe.db.count(
        "VPN ACCESS REQUEST",
        {
            "requester": current_user,
            "workflow_state": [
                "in",
                [
                    "Manager Approved",
                    "IT Processing"
                ]
            ]
        }
    )

    vpn_completed = frappe.db.count(
        "VPN ACCESS REQUEST",
        {
            "requester": current_user,
            "workflow_state": "Completed"
        }
    )


    # ---------------------------------------------------------
    # Meeting Room Bookings
    # ---------------------------------------------------------

    meeting_total = frappe.db.count(
        "MEETING ROOM BOOKING",
        {
            "requester": current_user
        }
    )

    # Meeting Room Booking currently has no approval stage.
    meeting_pending = 0

    meeting_in_progress = frappe.db.count(
        "MEETING ROOM BOOKING",
        {
            "requester": current_user,
            "status": "Booked"
        }
    )

    meeting_completed = frappe.db.count(
        "MEETING ROOM BOOKING",
        {
            "requester": current_user,
            "status": "Completed"
        }
    )


    # ---------------------------------------------------------
    # Shared Folder Requests
    # ---------------------------------------------------------

    shared_folder_total = frappe.db.count(
        "SHARED FOLDER REQUEST",
        {
            "requester": current_user
        }
    )

    shared_folder_pending = frappe.db.count(
        "SHARED FOLDER REQUEST",
        {
            "requester": current_user,
            "workflow_state": "Submitted"
        }
    )

    shared_folder_in_progress = frappe.db.count(
        "SHARED FOLDER REQUEST",
        {
            "requester": current_user,
            "workflow_state": [
                "in",
                [
                    "IT Manager Approve",
                    "IT Processing",
                    "Implementer INFRA",
                    "Resubmission Required"
                ]
            ]
        }
    )

    shared_folder_completed = frappe.db.count(
        "SHARED FOLDER REQUEST",
        {
            "requester": current_user,
            "workflow_state": "Completed"
        }
    )


    # ---------------------------------------------------------
    # Combined Portal Counts
    # ---------------------------------------------------------

    return {
        "total": (
            vpn_total
            + meeting_total
            + shared_folder_total
        ),

        "pending": (
            vpn_pending
            + meeting_pending
            + shared_folder_pending
        ),

        "in_progress": (
            vpn_in_progress
            + meeting_in_progress
            + shared_folder_in_progress
        ),

        "completed": (
            vpn_completed
            + meeting_completed
            + shared_folder_completed
        ),

        "services": {
            "vpn": {
                "total": vpn_total,
                "pending": vpn_pending,
                "in_progress": vpn_in_progress,
                "completed": vpn_completed
            },

            "meeting_room": {
                "total": meeting_total,
                "pending": meeting_pending,
                "in_progress": meeting_in_progress,
                "completed": meeting_completed
            },

            "shared_folder": {
                "total": shared_folder_total,
                "pending": shared_folder_pending,
                "in_progress": shared_folder_in_progress,
                "completed": shared_folder_completed
            }
        }
    }


@frappe.whitelist()
def get_my_requests(category="all", limit=100):
    """Return the logged-in user's requests across portal services."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")

    allowed_categories = [
        "all",
        "pending",
        "in_progress",
        "completed"
    ]

    if category not in allowed_categories:
        frappe.throw("Invalid request category.")

    try:
        limit = int(limit)
    except (TypeError, ValueError):
        limit = 100

    limit = max(
        1,
        min(limit, 200)
    )

    requests = []


    # ---------------------------------------------------------
    # VPN ACCESS REQUEST
    # ---------------------------------------------------------

    vpn_filters = {
        "requester": current_user
    }

    if category == "pending":
        vpn_filters["workflow_state"] = "Submitted"

    elif category == "in_progress":
        vpn_filters["workflow_state"] = [
            "in",
            [
                "Manager Approved",
                "IT Processing"
            ]
        ]

    elif category == "completed":
        vpn_filters["workflow_state"] = "Completed"

    vpn_rows = frappe.get_all(
        "VPN ACCESS REQUEST",
        filters=vpn_filters,
        fields=[
            "name",
            "workflow_state",
            "creation",
            "modified"
        ],
        order_by="creation desc",
        limit_page_length=limit
    )

    for row in vpn_rows:
        requests.append({
            "doctype": "VPN ACCESS REQUEST",
            "request_type": "VPN Access Request",
            "name": row.name,
            "title": row.name,
            "status": row.workflow_state or "",
            "creation": row.creation,
            "modified": row.modified
        })


    # ---------------------------------------------------------
    # MEETING ROOM BOOKING
    # ---------------------------------------------------------

    meeting_filters = {
        "requester": current_user
    }

    if category == "pending":

        # Meeting Room Booking has no approval stage.
        meeting_filters["name"] = [
            "=",
            ""
        ]

    elif category == "in_progress":
        meeting_filters["status"] = "Booked"

    elif category == "completed":
        meeting_filters["status"] = "Completed"

    meeting_rows = frappe.get_all(
        "MEETING ROOM BOOKING",
        filters=meeting_filters,
        fields=[
            "name",
            "meeting_title",
            "meeting_room",
            "status",
            "start_datetime",
            "end_datetime",
            "creation",
            "modified"
        ],
        order_by="creation desc",
        limit_page_length=limit
    )

    for row in meeting_rows:
        requests.append({
            "doctype": "MEETING ROOM BOOKING",
            "request_type": "Meeting Room Booking",
            "name": row.name,
            "title": row.meeting_title or row.name,
            "status": row.status or "",
            "creation": row.creation,
            "modified": row.modified
        })


    # ---------------------------------------------------------
    # SHARED FOLDER REQUEST
    # ---------------------------------------------------------

    shared_folder_filters = {
        "requester": current_user
    }

    if category == "pending":

        shared_folder_filters[
            "workflow_state"
        ] = "Submitted"

    elif category == "in_progress":

        shared_folder_filters[
            "workflow_state"
        ] = [
            "in",
            [
                "IT Manager Approve",
                "IT Processing",
                "Implementer INFRA",
                "Resubmission Required"
            ]
        ]

    elif category == "completed":

        shared_folder_filters[
            "workflow_state"
        ] = "Completed"

    shared_folder_rows = frappe.get_all(
        "SHARED FOLDER REQUEST",
        filters=shared_folder_filters,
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

    for row in shared_folder_rows:

        title = (
            row.folder_category
            or row.name
        )

        requests.append({
            "doctype": "SHARED FOLDER REQUEST",
            "request_type": "Shared Folder Request",
            "name": row.name,
            "title": title,
            "status": row.workflow_state or "",
            "creation": row.creation,
            "modified": row.modified
        })


    # ---------------------------------------------------------
    # Sort newest first
    # ---------------------------------------------------------

    requests.sort(
        key=lambda row: row.get(
            "creation"
        ),
        reverse=True
    )

    return requests[:limit]

@frappe.whitelist(methods=["GET"])
def get_my_request_details(doctype, request_name):
    """Return details of a request owned by the logged-in employee."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    allowed_doctypes = {
        "VPN ACCESS REQUEST",
        "SHARED FOLDER REQUEST",
        "MEETING ROOM BOOKING"
    }

    if doctype not in allowed_doctypes:
        frappe.throw("Invalid service.", frappe.PermissionError)

    # Check ownership before retrieving request details.
    owner = frappe.db.get_value(
        doctype,
        request_name,
        "requester"
    )

    if not owner or owner != current_user:
        frappe.throw(
            "You are not permitted to view this request.",
            frappe.PermissionError
        )

    doc = frappe.get_doc(doctype, request_name)

    if doctype == "VPN ACCESS REQUEST":
        return {
            "doctype": doctype,
            "name": doc.name,
            "status": doc.workflow_state,

	    # VPN RESUBMISSION EDIT PERMISSION
            "can_resubmit": (
                doc.workflow_state == "Resubmission Required"
                and doc.docstatus == 1
                and doc.owner == current_user
                and doc.requester == current_user
                and frappe.has_permission(
                    "VPN ACCESS REQUEST",
                    "write",
                    doc=doc,
                    user=current_user
                )
            ),    

	        "details": {
                "Employee": doc.employee_name,
                "Email": doc.employee_email,
                "Department": doc.employee_department,
                "VPN Account": doc.employee_vpn_account,
                "Computer Name": doc.computer_name,
                "Serial Number": doc.employee_sn,
                "Purpose": doc.employee_vpn_purpose,
                "Start Date": doc.start_date,
                "End Date": doc.end_date
            },
            "vpn_requirements": [
                {
		    "name": row.name,                   
		    "ipurl": row.ipurl,
                    "port": row.port,
                    "server_pathdb_name": row.server_pathdb_name,
                    "db_user_id": row.db_user_id
                }
                for row in doc.table_grdk
            ]
        }

    if doctype == "SHARED FOLDER REQUEST":
        return {
            "doctype": doctype,
            "name": doc.name,
            "status": doc.workflow_state,

            # Editing is available only to the requester
            # during Resubmission Required.
            "can_resubmit": (
                doc.workflow_state == "Resubmission Required"
                and doc.docstatus == 1
                and doc.owner == frappe.session.user
                and doc.get("requester") == frappe.session.user
                and frappe.has_permission(
                    doctype,
                    "write",
                    doc=doc,
                    user=frappe.session.user
                )
            ),

            "details": {
                "Employee": doc.employee_name,
                "Email": doc.employee_email,
                "Department": doc.employee_department,
                "Folder Category": doc.folder_category,
                "Reason for Access": doc.reason_for_access,
		"INFRA REMARKS": doc.infra_remarks or ""           
	   	 },

            "authorized_users": [
                {
                    "name": row.name,
                    "folder_name": row.folder_name,
                    "company_email": row.company_email,
                    "permission": row.permission
                }
                for row in doc.table_list
            ]
        }

# ============================================================
# ESP VPN RESUBMISSION SAVE API V2
# ============================================================

@frappe.whitelist(methods=["POST"])
def save_vpn_resubmission(
    request_name,
    computer_name=None,
    employee_sn=None,
    vpn_requirements=None
):
    """Save permitted VPN fields during requester resubmission."""

    import json

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Login required.", frappe.PermissionError)

    if not request_name:
        frappe.throw("VPN Request ID is required.")

    doc = frappe.get_doc("VPN ACCESS REQUEST", request_name)

    # Verify requester ownership.
    if doc.owner != current_user or doc.requester != current_user:
        frappe.throw(
            "You are not permitted to edit this request.",
            frappe.PermissionError
        )

    # Only submitted requests awaiting resubmission may be edited.
    if doc.workflow_state != "Resubmission Required" or doc.docstatus != 1:
        frappe.throw("This VPN request is not available for editing.")

    doc.check_permission("write")

    if computer_name is not None:
        doc.computer_name = computer_name

    if employee_sn is not None:
        doc.employee_sn = employee_sn

    # Update existing VPN requirement rows only.
    if vpn_requirements is not None:

        if isinstance(vpn_requirements, str):
            try:
                vpn_requirements = json.loads(vpn_requirements)
            except (ValueError, TypeError):
                frappe.throw("Invalid VPN requirements data.")

        if not isinstance(vpn_requirements, list):
            frappe.throw("VPN requirements must be a list.")

        existing_rows = {
            row.name: row
            for row in doc.table_grdk
        }

        if len(vpn_requirements) != len(existing_rows):
            frappe.throw(
                "VPN requirement row count does not match."
            )

        submitted_names = set()

        allowed_fields = (
            "ipurl",
            "port",
            "server_pathdb_name",
            "db_user_id"
        )

        for item in vpn_requirements:

            if not isinstance(item, dict):
                frappe.throw("Invalid VPN requirement row.")

            row_name = item.get("name")

            if (
                not isinstance(row_name, str)
                or row_name not in existing_rows
                or row_name in submitted_names
            ):
                frappe.throw(
                    "Invalid or duplicate VPN requirement row."
                )

            submitted_names.add(row_name)

            row = existing_rows[row_name]

            for fieldname in allowed_fields:
                if fieldname in item:
                    value = item[fieldname]

                    if value is not None and not isinstance(value, str):
                        frappe.throw(
                            "Invalid value for VPN requirement field."
                        )

                    row.set(fieldname, value or "")

    # Submitted-document permission handling.
    # Ownership, workflow state and Write permission were checked.
    doc.flags.ignore_permissions = True

    try:
        doc.save()
    finally:
        doc.flags.ignore_permissions = False

    return {
        "success": True,
        "message": "VPN request changes saved successfully.",
        "name": doc.name,
        "workflow_state": doc.workflow_state,
        "computer_name": doc.computer_name,
        "employee_sn": doc.employee_sn,
        "vpn_requirements": [
            {
                "name": row.name,
                "ipurl": row.ipurl,
                "port": row.port,
                "server_pathdb_name": row.server_pathdb_name,
                "db_user_id": row.db_user_id
            }
            for row in doc.table_grdk
        ]
    }
