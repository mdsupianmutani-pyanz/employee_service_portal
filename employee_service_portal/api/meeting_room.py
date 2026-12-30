import frappe


@frappe.whitelist()
def get_available_rooms(start_datetime, end_datetime, booking_name=None):
    """Return active meeting rooms without an overlapping booking."""

    if not start_datetime or not end_datetime:
        return []

    start_datetime = frappe.utils.get_datetime(start_datetime)
    end_datetime = frappe.utils.get_datetime(end_datetime)

    if end_datetime <= start_datetime:
        return []

    rooms = frappe.get_all(
        "MEETING ROOM",
        filters={
            "active": 1
        },
        fields=[
            "name",
            "room_display_name",
            "capacity"
        ],
        order_by="room_display_name asc"
    )

    available_rooms = []

    for room in rooms:

        filters = {
            "meeting_room": room.name,
            "status": "Booked",
            "start_datetime": ["<", end_datetime],
            "end_datetime": [">", start_datetime]
        }

        if booking_name:
            filters["name"] = ["!=", booking_name]

        conflict = frappe.db.exists(
            "MEETING ROOM BOOKING",
            filters
        )

        if not conflict:
            available_rooms.append(room)

    return available_rooms

@frappe.whitelist()
@frappe.validate_and_sanitize_search_inputs
def search_available_rooms(
    doctype,
    txt,
    searchfield,
    start,
    page_len,
    filters
):
    start_datetime = filters.get("start_datetime")
    end_datetime = filters.get("end_datetime")
    booking_name = filters.get("booking_name")

    if not start_datetime or not end_datetime:
        return []

    start_datetime = frappe.utils.get_datetime(start_datetime)
    end_datetime = frappe.utils.get_datetime(end_datetime)

    if end_datetime <= start_datetime:
        return []

    params = {
        "txt": "%" + txt + "%",
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "booking_name": booking_name or "",
        "start": start,
        "page_len": page_len
    }

    return frappe.db.sql(
        """
        SELECT
            room.name,
            room.room_display_name
        FROM `tabMEETING ROOM` room
        WHERE
            room.active = 1

            AND (
                room.room_display_name LIKE %(txt)s
                OR room.name LIKE %(txt)s
            )

            AND NOT EXISTS (
                SELECT 1
                FROM `tabMEETING ROOM BOOKING` booking
                WHERE
                    booking.meeting_room = room.name
                    AND booking.status = 'Booked'
                    AND booking.name != %(booking_name)s
                    AND booking.start_datetime < %(end_datetime)s
                    AND booking.end_datetime > %(start_datetime)s
            )

        ORDER BY room.room_display_name ASC

        LIMIT %(start)s, %(page_len)s
        """,
        params
    )

@frappe.whitelist()
def cancel_booking(booking_name, cancellation_reason):
    """Cancel a meeting room booking owned by the logged-in requester."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")

    if not booking_name:
        frappe.throw("Meeting Room Booking is required.")

    if not cancellation_reason or not cancellation_reason.strip():
        frappe.throw("Cancellation Reason is required.")

    booking = frappe.get_doc(
        "MEETING ROOM BOOKING",
        booking_name
    )

    # Only the original requester can cancel the booking
    if booking.requester != current_user:
        frappe.throw(
            "You are not allowed to cancel this booking.",
            frappe.PermissionError
        )

    # Only active bookings can be cancelled
    if booking.status != "Booked":
        frappe.throw(
            "Only a Booked meeting room booking can be cancelled."
        )

    booking.status = "Cancelled"
    booking.cancelled_on = frappe.utils.now_datetime()
    booking.cancellation_reason = cancellation_reason.strip()

    booking.save()

    return {
        "status": "Cancelled",
        "cancelled_on": booking.cancelled_on
    }

def complete_expired_bookings():
    """Mark Booked meeting room bookings as Completed after end_datetime."""

    now = frappe.utils.now_datetime()

    bookings = frappe.get_all(
        "MEETING ROOM BOOKING",
        filters={
            "status": "Booked",
            "end_datetime": ["<=", now]
        },
        pluck="name"
    )

    completed = 0

    for booking_name in bookings:
        frappe.db.set_value(
            "MEETING ROOM BOOKING",
            booking_name,
            "status",
            "Completed",
            update_modified=True
        )

        completed += 1

    frappe.db.commit()

    return completed

@frappe.whitelist()
def get_room_schedule(schedule_date=None):
    """Return meeting rooms and bookings for one calendar date."""

    current_user = frappe.session.user

    if current_user == "Guest":
        frappe.throw("Please log in to continue.")

    if not schedule_date:
        schedule_date = frappe.utils.today()

    schedule_date = frappe.utils.getdate(schedule_date)

    day_start = frappe.utils.get_datetime(
        str(schedule_date) + " 00:00:00"
    )

    day_end = frappe.utils.get_datetime(
        str(
            frappe.utils.add_days(
                schedule_date,
                1
            )
        ) + " 00:00:00"
    )

    # ---------------------------------------------------------
    # Active Meeting Rooms
    # ---------------------------------------------------------

    rooms = frappe.get_all(
        "MEETING ROOM",
        filters={
            "active": 1
        },
        fields=[
            "name",
            "room_display_name",
            "capacity"
        ],
        order_by="room_display_name asc"
    )

    # ---------------------------------------------------------
    # Bookings overlapping selected date
    # ---------------------------------------------------------

    bookings = frappe.get_all(
        "MEETING ROOM BOOKING",
        filters={
            "start_datetime": ["<", day_end],
            "end_datetime": [">", day_start]
        },
        fields=[
            "name",
            "meeting_title",
            "meeting_room",
            "start_datetime",
            "end_datetime",
            "status",
            "requester"
        ],
        order_by="start_datetime asc"
    )

    # ---------------------------------------------------------
    # Group bookings under their respective rooms
    # ---------------------------------------------------------

    room_data = []

    for room in rooms:

        room_bookings = []

        for booking in bookings:

            if booking.meeting_room != room.name:
                continue

            room_bookings.append({
                "name": booking.name,
                "meeting_title": booking.meeting_title or booking.name,
                "start_datetime": booking.start_datetime,
                "end_datetime": booking.end_datetime,
                "status": booking.status or "",
                "is_mine": booking.requester == current_user
            })

        room_data.append({
            "name": room.name,
            "room_display_name": (
                room.room_display_name
                or room.name
            ),
            "capacity": room.capacity or 0,
            "bookings": room_bookings
        })

    return {
        "date": str(schedule_date),
        "rooms": room_data
    }

@frappe.whitelist(methods=["GET"])
def get_booking_details(booking_name):

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            "Login required.",
            frappe.PermissionError
        )

    doc = frappe.get_doc(
        "MEETING ROOM BOOKING",
        booking_name
    )

    is_owner = doc.requester == user
    is_admin = (
        user == "Administrator"
        or "System Manager" in frappe.get_roles(user)
    )

    if not is_owner and not is_admin:
        frappe.throw(
            "You cannot view this booking's private details.",
            frappe.PermissionError
        )

    doc.check_permission("read")

    return {
        "name": doc.name,
        "meeting_title": doc.meeting_title,
        "meeting_room": doc.meeting_room,
        "start_datetime": doc.start_datetime,
        "end_datetime": doc.end_datetime,
        "employee_name": doc.employee_name,
        "employee_email": doc.employee_email,
        "status": doc.status,
        "number_of_attendees": doc.number_of_attendees,
        "purpose": doc.purpose
    }
