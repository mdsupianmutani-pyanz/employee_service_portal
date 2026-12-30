import frappe


# =========================================================
# IT MANAGER SECURITY
# =========================================================

def check_it_manager_access():


    """
    Ensure the current user is allowed to access
    IT Manager reporting functions.
    """

    if frappe.session.user == "Guest":
        frappe.throw(
            "Please log in to continue.",
            frappe.PermissionError
        )

    roles = frappe.get_roles(
        frappe.session.user
    )

    if "IT MANAGER" not in roles:
        frappe.throw(
            "You are not permitted to access the IT Manager Dashboard.",
            frappe.PermissionError
        )


# =========================================================
# MAIN DASHBOARD
# =========================================================



# ============================================================
# ESP CURRENT ASSIGNEE API V1
# ============================================================

def resolve_current_assignee(row, doctype):
    """Resolve active assignee based on workflow stage."""

    state = row.workflow_state

    assignee = None

    if doctype == "VPN ACCESS REQUEST":

        if state == "Submitted":
            assignee = row.reporting_manager_user

        elif state in (
            "Manager Approved",
            "IT Processing"
        ):
            assignee = row.it_manager_user

    elif doctype == "SHARED FOLDER REQUEST":

        if state == "Submitted":
            assignee = row.reporting_manager_user

        elif state == "IT Processing":
            assignee = row.it_manager_user

        elif state in (
            "IT Manager Approve",
            "Implementer INFRA"
        ):
            assignee = (
                row.implementer_user
                or row.implementer_email
            )

    if not assignee:
        return {
            "current_assignee": None,
            "current_assignee_name": (
                "Unassigned"
                if state in (
                    "Submitted",
                    "Manager Approved",
                    "IT Processing",
                    "IT Manager Approve",
                    "Implementer INFRA"
                )
                else "—"
            )
        }

    full_name = frappe.db.get_value(
        "User",
        assignee,
        "full_name"
    )

    return {
        "current_assignee": assignee,
        "current_assignee_name": full_name or assignee
    }

# END ESP CURRENT ASSIGNEE API V1


@frappe.whitelist()
def get_it_dashboard(
    request_service=None,
    status=None,
    employee=None,
    department=None,
    date_from=None,
    date_to=None,
    request_id=None
):
    """
    Return IT Manager dashboard statistics and a combined
    Employee Service Portal request report.

    Supported services:

    - VPN ACCESS REQUEST
    - MEETING ROOM BOOKING
    """

    check_it_manager_access()


    # =====================================================
    # NORMALISE FILTER VALUES
    # =====================================================

    request_service = (
        request_service.strip()
        if request_service
        else ""
    )

    status = (
        status.strip()
        if status
        else ""
    )

    employee = (
        employee.strip()
        if employee
        else ""
    )

    department = (
        department.strip()
        if department
        else ""
    )

    request_id = (
        request_id.strip()
        if request_id
        else ""
    )


    # =====================================================
    # VPN KPI STATISTICS
    # =====================================================

    vpn_stats = {

        "submitted": frappe.db.count(
            "VPN ACCESS REQUEST",
            {
                "workflow_state": "Submitted"
            }
        ),

        "manager_approved": frappe.db.count(
            "VPN ACCESS REQUEST",
            {
                "workflow_state": "Manager Approved"
            }
        ),

        "it_processing": frappe.db.count(
            "VPN ACCESS REQUEST",
            {
                "workflow_state": "IT Processing"
            }
        ),

        "completed": frappe.db.count(
            "VPN ACCESS REQUEST",
            {
                "workflow_state": "Completed"
            }
        ),

        "resubmission_required": frappe.db.count(
            "VPN ACCESS REQUEST",
            {
                "workflow_state":
                    "Resubmission Required"
            }
        ),

        "rejected": frappe.db.count(
            "VPN ACCESS REQUEST",
            {
                "workflow_state": [
                    "in",
                    [
                        "Rejected",
                        "Manager Rejected"
                    ]
                ]
            }
        ),

        "total": frappe.db.count(
            "VPN ACCESS REQUEST"
        )
    }


    # =====================================================
    # MEETING ROOM KPI STATISTICS
    # =====================================================

    today = frappe.utils.getdate()

    day_start = frappe.utils.get_datetime(
        str(today) + " 00:00:00"
    )

    day_end = frappe.utils.get_datetime(
        str(today) + " 23:59:59"
    )


    meeting_stats = {

        "today": frappe.db.count(
            "MEETING ROOM BOOKING",
            {
                "start_datetime": [
                    "between",
                    [
                        day_start,
                        day_end
                    ]
                ],

                "status": [
                    "!=",
                    "Cancelled"
                ]
            }
        ),

        "booked": frappe.db.count(
            "MEETING ROOM BOOKING",
            {
                "status": "Booked"
            }
        ),

        "completed": frappe.db.count(
            "MEETING ROOM BOOKING",
            {
                "status": "Completed"
            }
        ),

        "cancelled": frappe.db.count(
            "MEETING ROOM BOOKING",
            {
                "status": "Cancelled"
            }
        ),

        "total": frappe.db.count(
            "MEETING ROOM BOOKING"
        )
    }


    # =====================================================
    # SHARED FOLDER KPI STATISTICS
    # =====================================================

    shared_folder_stats = {

        "submitted": frappe.db.count(
            "SHARED FOLDER REQUEST",
            {
                "workflow_state": "Submitted"
            }
        ),

        "it_manager_approve": frappe.db.count(
            "SHARED FOLDER REQUEST",
            {
                "workflow_state": "IT Manager Approve"
            }
        ),

        "it_processing": frappe.db.count(
            "SHARED FOLDER REQUEST",
            {
                "workflow_state": "IT Processing"
            }
        ),

        "implementer_infra": frappe.db.count(
            "SHARED FOLDER REQUEST",
            {
                "workflow_state": "Implementer INFRA"
            }
        ),

        "completed": frappe.db.count(
            "SHARED FOLDER REQUEST",
            {
                "workflow_state": "Completed"
            }
        ),

        "total": frappe.db.count(
            "SHARED FOLDER REQUEST"
        )
    }


    # =====================================================
    # ACTIVE MEETING ROOMS
    # =====================================================

    active_rooms = frappe.db.count(
        "MEETING ROOM",
        {
            "active": 1
        }
    )

    # =====================================================
    # DATE FILTER VALUES
    # =====================================================

    date_from_value = None
    date_to_value = None


    if date_from:

        date_from_date = frappe.utils.getdate(
            date_from
        )

        date_from_value = frappe.utils.get_datetime(
            str(date_from_date)
            + " 00:00:00"
        )


    if date_to:

        date_to_date = frappe.utils.getdate(
            date_to
        )

        date_to_value = frappe.utils.get_datetime(
            str(date_to_date)
            + " 23:59:59"
        )


    # =====================================================
    # COMBINED REPORT RESULTS
    # =====================================================

    report_rows = []


    # =====================================================
    # VPN ACCESS REQUEST
    # =====================================================

    if request_service in (
        "",
        "VPN ACCESS REQUEST"
    ):

        vpn_filters = {}


        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        if status:

            vpn_statuses = [
                "DRAFT",
                "Submitted",
                "Manager Approved",
                "Manager Rejected",
                "IT Processing",
                "Completed",
                "Resubmission Required",
                "Rejected"
            ]

            if status in vpn_statuses:

                vpn_filters[
                    "workflow_state"
                ] = status

            else:

                # Status belongs to another service.
                # Do not return VPN records.
                vpn_filters = None


        if vpn_filters is not None:

            # ---------------------------------------------
            # Employee
            # ---------------------------------------------

            if employee:

                vpn_filters[
                    "employee_name"
                ] = [
                    "like",
                    "%" + employee + "%"
                ]


            # ---------------------------------------------
            # Department
            # ---------------------------------------------

            if department:

                vpn_filters[
                    "employee_department"
                ] = department


            # ---------------------------------------------
            # Request ID
            # ---------------------------------------------

            if request_id:

                vpn_filters[
                    "name"
                ] = [
                    "like",
                    "%" + request_id + "%"
                ]


            # ---------------------------------------------
            # Creation Date
            # ---------------------------------------------

            if (
                date_from_value
                and
                date_to_value
            ):

                vpn_filters[
                    "creation"
                ] = [
                    "between",
                    [
                        date_from_value,
                        date_to_value
                    ]
                ]

            elif date_from_value:

                vpn_filters[
                    "creation"
                ] = [
                    ">=",
                    date_from_value
                ]

            elif date_to_value:

                vpn_filters[
                    "creation"
                ] = [
                    "<=",
                    date_to_value
                ]


            # ---------------------------------------------
            # Retrieve VPN Records
            # ---------------------------------------------

            vpn_rows = frappe.get_all(
                "VPN ACCESS REQUEST",
                filters=vpn_filters,
                fields=[
                    "name",
                    "employee_name",
                    "employee_department",
                    "workflow_state",
                    "reporting_manager_user",
                    "it_manager_user",
                    "creation",
                    "modified"
                ],
                order_by="modified desc"
            )


            for row in vpn_rows:

                assignee_info = resolve_current_assignee(
                    row, "VPN ACCESS REQUEST"
                )

                report_rows.append(
                    {
                        "name":
                            row.name,

                        "request_service":
                            "VPN ACCESS REQUEST",

                        "request_service_label":
                            "VPN Access Request",

                        "employee_name":
                            row.employee_name,

                        "employee_department":
                            row.employee_department,

                        "status":
                            row.workflow_state,

                        # Compatibility with the
                        # current dashboard JavaScript.
                        "workflow_state":
                            row.workflow_state,

                        "creation":
                            row.creation,

                        "current_assignee":
                            assignee_info["current_assignee"],

                        "current_assignee_name":
                            assignee_info["current_assignee_name"],

                        "modified":
                            row.modified
                    }
                )


    # =====================================================
    # MEETING ROOM BOOKING
    # =====================================================

    if request_service in (
        "",
        "MEETING ROOM BOOKING"
    ):

        meeting_filters = {}


        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        if status:

            meeting_statuses = [
                "Booked",
                "Cancelled",
                "Completed"
            ]

            if status in meeting_statuses:

                meeting_filters[
                    "status"
                ] = status

            else:

                # Status belongs to another service.
                # Do not return Meeting Room records.
                meeting_filters = None


        if meeting_filters is not None:

            # ---------------------------------------------
            # Employee
            # ---------------------------------------------

            if employee:

                meeting_filters[
                    "employee_name"
                ] = [
                    "like",
                    "%" + employee + "%"
                ]


            # ---------------------------------------------
            # Department
            # ---------------------------------------------

            if department:

                meeting_filters[
                    "employee_department"
                ] = department


            # ---------------------------------------------
            # Request ID
            # ---------------------------------------------

            if request_id:

                meeting_filters[
                    "name"
                ] = [
                    "like",
                    "%" + request_id + "%"
                ]


            # ---------------------------------------------
            # Creation Date
            # ---------------------------------------------

            if (
                date_from_value
                and
                date_to_value
            ):

                meeting_filters[
                    "creation"
                ] = [
                    "between",
                    [
                        date_from_value,
                        date_to_value
                    ]
                ]

            elif date_from_value:

                meeting_filters[
                    "creation"
                ] = [
                    ">=",
                    date_from_value
                ]

            elif date_to_value:

                meeting_filters[
                    "creation"
                ] = [
                    "<=",
                    date_to_value
                ]


            # ---------------------------------------------
            # Retrieve Meeting Room Records
            # ---------------------------------------------

            meeting_rows = frappe.get_all(
                "MEETING ROOM BOOKING",
                filters=meeting_filters,
                fields=[
                    "name",
                    "employee_name",
                    "employee_department",
                    "status",
                    "creation",
                    "modified"
                ],
                order_by="modified desc"
            )


            for row in meeting_rows:

                report_rows.append(
                    {
                        "name":
                            row.name,

                        "request_service":
                            "MEETING ROOM BOOKING",

                        "request_service_label":
                            "Meeting Room Booking",

                        "employee_name":
                            row.employee_name,

                        "employee_department":
                            row.employee_department,

                        "status":
                            row.status,

                        # Compatibility with the
                        # current dashboard JavaScript.
                        "workflow_state":
                            row.status,

                        "creation":
                            row.creation,

                        "current_assignee":
                            None,

                        "current_assignee_name":
                            "—",

                        "modified":
                            row.modified
                    }
                )

    # =====================================================
    # SHARED FOLDER REQUEST
    # =====================================================

    if request_service in (
        "",
        "SHARED FOLDER REQUEST"
    ):

        shared_folder_filters = {}


        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        if status:

            shared_folder_statuses = [
                "DRAFT",
                "Submitted",
                "Manager Rejected",
                "IT Manager Approve",
                "IT Processing",
                "Implementer INFRA",
                "Resubmission Required",
                "Rejected",
                "Completed"
            ]

            if status in shared_folder_statuses:

                shared_folder_filters[
                    "workflow_state"
                ] = status

            else:

                # Status belongs to another service.
                # Do not return Shared Folder records.
                shared_folder_filters = None


        if shared_folder_filters is not None:

            # ---------------------------------------------
            # Employee
            # ---------------------------------------------

            if employee:

                shared_folder_filters[
                    "employee_name"
                ] = [
                    "like",
                    "%" + employee + "%"
                ]


            # ---------------------------------------------
            # Department
            # ---------------------------------------------

            if department:

                shared_folder_filters[
                    "employee_department"
                ] = department


            # ---------------------------------------------
            # Request ID
            # ---------------------------------------------

            if request_id:

                shared_folder_filters[
                    "name"
                ] = [
                    "like",
                    "%" + request_id + "%"
                ]


            # ---------------------------------------------
            # Creation Date
            # ---------------------------------------------

            if (
                date_from_value
                and
                date_to_value
            ):

                shared_folder_filters[
                    "creation"
                ] = [
                    "between",
                    [
                        date_from_value,
                        date_to_value
                    ]
                ]

            elif date_from_value:

                shared_folder_filters[
                    "creation"
                ] = [
                    ">=",
                    date_from_value
                ]

            elif date_to_value:

                shared_folder_filters[
                    "creation"
                ] = [
                    "<=",
                    date_to_value
                ]


            # ---------------------------------------------
            # Retrieve Shared Folder Records
            # ---------------------------------------------

            shared_folder_rows = frappe.get_all(
                "SHARED FOLDER REQUEST",
                filters=shared_folder_filters,
                fields=[
                    "name",
                    "employee_name",
                    "employee_department",
                    "workflow_state",
                    "reporting_manager_user",
                    "it_manager_user",
                    "implementer_user",
                    "implementer_email",
                    "creation",
                    "modified"
                ],
                order_by="modified desc"
            )


            for row in shared_folder_rows:

                assignee_info = resolve_current_assignee(
                    row, "SHARED FOLDER REQUEST"
                )

                report_rows.append(
                    {
                        "name":
                            row.name,

                        "request_service":
                            "SHARED FOLDER REQUEST",

                        "request_service_label":
                            "Shared Folder Request",

                        "employee_name":
                            row.employee_name,

                        "employee_department":
                            row.employee_department,

                        "status":
                            row.workflow_state,

                        # Compatibility with the
                        # current dashboard JavaScript.
                        "workflow_state":
                            row.workflow_state,

                        "creation":
                            row.creation,

                        "current_assignee":
                            assignee_info["current_assignee"],

                        "current_assignee_name":
                            assignee_info["current_assignee_name"],

                        "modified":
                            row.modified
                    }
                )


    # =====================================================
    # SORT COMBINED RESULTS
    # =====================================================

    report_rows.sort(
        key=lambda row:
            row.get("modified")
            or row.get("creation"),
        reverse=True
    )


    # =====================================================
    # FILTERED RECORD COUNT
    # =====================================================

    filtered_total = len(
        report_rows
    )


    # =====================================================
    # DASHBOARD TABLE
    #
    # Only first 10 records are displayed.
    # =====================================================

    service_requests = (
        report_rows[:10]
    )


    # =====================================================
    # DEPARTMENT OPTIONS
    #
    # Build from all supported services.
    # =====================================================

    vpn_departments = frappe.get_all(
        "VPN ACCESS REQUEST",
        filters={
            "employee_department": [
                "!=",
                ""
            ]
        },
        pluck="employee_department"
    )


    meeting_departments = frappe.get_all(
        "MEETING ROOM BOOKING",
        filters={
            "employee_department": [
                "!=",
                ""
            ]
        },
        pluck="employee_department"
    )


    shared_folder_departments = frappe.get_all(
        "SHARED FOLDER REQUEST",
        filters={
            "employee_department": [
                "!=",
                ""
            ]
        },
        pluck="employee_department"
    )


    departments = sorted(
        {
            department_name
            for department_name
            in (
                vpn_departments
                +
                meeting_departments
                +
                shared_folder_departments
            )
            if department_name
        }
    )

    # =====================================================
    # RETURN
    # =====================================================

    return {

        "vpn":
            vpn_stats,

        "meeting_room":
            meeting_stats,

        "shared_folder":
            shared_folder_stats,

        "active_rooms":
            active_rooms,

        # New general name.
        "service_requests":
            service_requests,

        # Keep this temporarily so the current JavaScript
        # continues working without breaking.
        "pending_vpn":
            service_requests,

        "filtered_total":
            filtered_total,

        "departments":
            departments,

        "filters": {

            "request_service":
                request_service,

            "status":
                status,

            "employee":
                employee,

            "department":
                department,

            "date_from":
                date_from,

            "date_to":
                date_to,

            "request_id":
                request_id
        },

        "generated_at":
            frappe.utils.now_datetime()
    }

# =========================================================
# EXPORT IT DASHBOARD TO EXCEL
# =========================================================

@frappe.whitelist()
def export_it_dashboard(
    request_service=None,
    status=None,
    employee=None,
    department=None,
    date_from=None,
    date_to=None,
    request_id=None
):
    """
    Export service request data using the same filters
    as the IT Manager Dashboard.

    Each Request Service has its own Excel report structure.
    """

    check_it_manager_access()

    request_service = (
        request_service or ""
    ).strip()

    status = (
        status or ""
    ).strip()

    employee = (
        employee or ""
    ).strip()

    department = (
        department or ""
    ).strip()

    date_from = (
        date_from or ""
    ).strip()

    date_to = (
        date_to or ""
    ).strip()

    request_id = (
        request_id or ""
    ).strip()


    # =====================================================
    # REQUIRE REQUEST SERVICE
    # =====================================================

    if not request_service:

        frappe.throw(
            "Please select a Request Service before exporting."
        )


    # =====================================================
    # VPN ACCESS REQUEST EXPORT
    # =====================================================

    if request_service == "VPN ACCESS REQUEST":

        rows = [
            [
                "Request ID",
                "Employee",
                "Department",
                "Created Date",
                "IP/URL",
                "Port",
                "Server Path/DB Name",
                "DB User ID"
            ]
        ]


        conditions = []
        values = {}


        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        if status:

            conditions.append(
                "workflow_state = %(status)s"
            )

            values["status"] = status


        # -------------------------------------------------
        # Request ID
        # -------------------------------------------------

        if request_id:

            conditions.append(
                "name LIKE %(request_id)s"
            )

            values["request_id"] = (
                "%" + request_id + "%"
            )


        # -------------------------------------------------
        # Employee
        # -------------------------------------------------

        if employee:

            conditions.append(
                "employee_name LIKE %(employee)s"
            )

            values["employee"] = (
                "%" + employee + "%"
            )


        # -------------------------------------------------
        # Department
        # -------------------------------------------------

        if department:

            conditions.append(
                "employee_department = %(department)s"
            )

            values["department"] = department


        # -------------------------------------------------
        # Date From
        # -------------------------------------------------

        if date_from:

            conditions.append(
                "DATE(creation) >= %(date_from)s"
            )

            values["date_from"] = date_from


        # -------------------------------------------------
        # Date To
        # -------------------------------------------------

        if date_to:

            conditions.append(
                "DATE(creation) <= %(date_to)s"
            )

            values["date_to"] = date_to


        # -------------------------------------------------
        # WHERE
        # -------------------------------------------------

        where_clause = ""

        if conditions:

            where_clause = (
                " WHERE "
                + " AND ".join(
                    conditions
                )
            )


        # -------------------------------------------------
        # Retrieve VPN Requests
        # -------------------------------------------------

        vpn_requests = frappe.db.sql(
            f"""
                SELECT
                    name,
                    employee_name,
                    employee_department,
                    creation

                FROM
                    `tabVPN ACCESS REQUEST`

                {where_clause}

                ORDER BY
                    creation DESC
            """,
            values,
            as_dict=True
        )


        # -------------------------------------------------
        # VPN Requirement Child Table
        # -------------------------------------------------

        for request in vpn_requests:

            requirements = frappe.get_all(
                "VPN Access Requirement",
                filters={
                    "parent":
                        request.name,

                    "parenttype":
                        "VPN ACCESS REQUEST",

                    "parentfield":
                        "table_grdk"
                },
                fields=[
                    "ipurl",
                    "port",
                    "server_pathdb_name",
                    "db_user_id",
                    "idx"
                ],
                order_by="idx asc"
            )


            # Request contains requirement rows

            if requirements:

                for requirement in requirements:

                    rows.append([
                        request.name,

                        request.employee_name
                        or "",

                        request.employee_department
                        or "",

                        request.creation,

                        requirement.ipurl
                        or "",

                        requirement.port
                        or "",

                        requirement.server_pathdb_name
                        or "",

                        requirement.db_user_id
                        or ""
                    ])


            # Request has no requirement rows

            else:

                rows.append([
                    request.name,

                    request.employee_name
                    or "",

                    request.employee_department
                    or "",

                    request.creation,

                    "",
                    "",
                    "",
                    ""
                ])


        # -------------------------------------------------
        # Generate VPN Excel
        # -------------------------------------------------

        return build_dashboard_xlsx(
            rows=rows,
            filename=
                "VPN_Access_Request_Report.xlsx",
            sheet_name=
                "VPN Access Requests"
        )


    # =====================================================
    # MEETING ROOM BOOKING EXPORT
    # =====================================================

    elif request_service == "MEETING ROOM BOOKING":

        rows = [
            [
                "Request ID",
                "Employee",
                "Department",
                "Meeting Title",
                "Meeting Room",
                "Start Date & Time",
                "End Date & Time",
                "Status"
            ]
        ]


        conditions = []
        values = {}


        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        if status:

            conditions.append(
                "status = %(status)s"
            )

            values["status"] = status


        # -------------------------------------------------
        # Request ID
        # -------------------------------------------------

        if request_id:

            conditions.append(
                "name LIKE %(request_id)s"
            )

            values["request_id"] = (
                "%" + request_id + "%"
            )


        # -------------------------------------------------
        # Employee
        # -------------------------------------------------

        if employee:

            conditions.append(
                "employee_name LIKE %(employee)s"
            )

            values["employee"] = (
                "%" + employee + "%"
            )


        # -------------------------------------------------
        # Department
        # -------------------------------------------------

        if department:

            conditions.append(
                "employee_department = %(department)s"
            )

            values["department"] = department


        # -------------------------------------------------
        # Date From
        # -------------------------------------------------

        if date_from:

            conditions.append(
                "DATE(creation) >= %(date_from)s"
            )

            values["date_from"] = date_from


        # -------------------------------------------------
        # Date To
        # -------------------------------------------------

        if date_to:

            conditions.append(
                "DATE(creation) <= %(date_to)s"
            )

            values["date_to"] = date_to


        # -------------------------------------------------
        # WHERE
        # -------------------------------------------------

        where_clause = ""

        if conditions:

            where_clause = (
                " WHERE "
                + " AND ".join(
                    conditions
                )
            )


        # -------------------------------------------------
        # Retrieve Meeting Room Bookings
        # -------------------------------------------------

        meeting_requests = frappe.db.sql(
            f"""
                SELECT
                    name,
                    employee_name,
                    employee_department,
                    meeting_title,
                    meeting_room,
                    start_datetime,
                    end_datetime,
                    status

                FROM
                    `tabMEETING ROOM BOOKING`

                {where_clause}

                ORDER BY
                    start_datetime DESC
            """,
            values,
            as_dict=True
        )


        # -------------------------------------------------
        # Add Meeting Room Rows
        # -------------------------------------------------

        for request in meeting_requests:

            rows.append([
                request.name,

                request.employee_name
                or "",

                request.employee_department
                or "",

                request.meeting_title
                or "",

                request.meeting_room
                or "",

                request.start_datetime
                or "",

                request.end_datetime
                or "",

                request.status
                or ""
            ])


        # -------------------------------------------------
        # Generate Meeting Room Excel
        # -------------------------------------------------

        return build_dashboard_xlsx(
            rows=rows,
            filename=
                "Meeting_Room_Booking_Report.xlsx",
            sheet_name=
                "Meeting Room Bookings"
        )


    # =====================================================
    # SHARED FOLDER REQUEST EXPORT
    # =====================================================

    elif request_service == "SHARED FOLDER REQUEST":

        rows = [
            [
                "Request ID",
                "Employee",
                "Department",
                "Request Date",
                "Folder Category",
                "Reason for Access",
                "Status",
                "IT Manager",
                "Implementer",
                "Implement Date",
                "Infra Remarks"
            ]
        ]


        conditions = []
        values = {}


        # -------------------------------------------------
        # Status
        # -------------------------------------------------

        if status:

            conditions.append(
                "workflow_state = %(status)s"
            )

            values["status"] = status


        # -------------------------------------------------
        # Request ID
        # -------------------------------------------------

        if request_id:

            conditions.append(
                "name LIKE %(request_id)s"
            )

            values["request_id"] = (
                "%" + request_id + "%"
            )


        # -------------------------------------------------
        # Employee
        # -------------------------------------------------

        if employee:

            conditions.append(
                "employee_name LIKE %(employee)s"
            )

            values["employee"] = (
                "%" + employee + "%"
            )


        # -------------------------------------------------
        # Department
        # -------------------------------------------------

        if department:

            conditions.append(
                "employee_department = %(department)s"
            )

            values["department"] = department


        # -------------------------------------------------
        # Date From
        # -------------------------------------------------

        if date_from:

            conditions.append(
                "DATE(creation) >= %(date_from)s"
            )

            values["date_from"] = date_from


        # -------------------------------------------------
        # Date To
        # -------------------------------------------------

        if date_to:

            conditions.append(
                "DATE(creation) <= %(date_to)s"
            )

            values["date_to"] = date_to


        # -------------------------------------------------
        # WHERE
        # -------------------------------------------------

        where_clause = ""

        if conditions:

            where_clause = (
                " WHERE "
                + " AND ".join(
                    conditions
                )
            )


        # -------------------------------------------------
        # Retrieve Shared Folder Requests
        # -------------------------------------------------

        shared_folder_requests = frappe.db.sql(
            f"""
                SELECT
                    name,
                    employee_name,
                    employee_department,
                    request_date,
                    folder_category,
                    reason_for_access,
                    workflow_state,
                    it_manager_user,
                    implementer_name,
                    implement_date,
                    infra_remarks

                FROM
                    `tabSHARED FOLDER REQUEST`

                {where_clause}

                ORDER BY
                    creation DESC
            """,
            values,
            as_dict=True
        )


        # -------------------------------------------------
        # Add Shared Folder Rows
        # -------------------------------------------------

        for request in shared_folder_requests:

            rows.append([
                request.name,

                request.employee_name
                or "",

                request.employee_department
                or "",

                request.request_date
                or "",

                request.folder_category
                or "",

                request.reason_for_access
                or "",

                request.workflow_state
                or "",

                request.it_manager_user
                or "",

                request.implementer_name
                or "",

                request.implement_date
                or "",

                request.infra_remarks
                or ""
            ])


        # -------------------------------------------------
        # Generate Shared Folder Excel
        # -------------------------------------------------

        return build_dashboard_xlsx(
            rows=rows,
            filename=
                "Shared_Folder_Request_Report.xlsx",
            sheet_name=
                "Shared Folder Requests"
        )


    # =====================================================
    # UNSUPPORTED REQUEST SERVICE
    # =====================================================

    else:

        frappe.throw(
            "The selected Request Service is not supported for export."
        )


# =========================================================
# BUILD EXCEL RESPONSE
# =========================================================

def build_dashboard_xlsx(
    rows,
    filename,
    sheet_name
):
    """
    Generate an XLSX file and return it as a
    Frappe binary response.
    """

    from frappe.utils.xlsxutils import make_xlsx

    xlsx_file = make_xlsx(
        rows,
        sheet_name
    )

    frappe.response["filename"] = (
        filename
    )

    frappe.response["filecontent"] = (
        xlsx_file.getvalue()
    )

    frappe.response["type"] = "binary"
