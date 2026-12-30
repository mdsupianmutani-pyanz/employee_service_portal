frappe.views.calendar["MEETING ROOM BOOKING"] = {

    field_map: {
        start: "start_datetime",
        end: "end_datetime",
        id: "name",
        title: "calendar_title",
        allDay: "all_day",
        status: "status"
    },

    gantt: false,

    get_events_method: "frappe.desk.calendar.get_events"
};


/*
 * =========================================================
 * Employee Service Portal
 * Meeting Room Booking Calendar Styling
 * =========================================================
 */

function load_meeting_room_calendar_style() {

    // Apply immediately
    apply_meeting_room_calendar_style();

    // Frappe renders the calendar asynchronously.
    // Run again after the calendar has had time to render.
    setTimeout(
        apply_meeting_room_calendar_style,
        300
    );

    setTimeout(
        apply_meeting_room_calendar_style,
        800
    );

    setTimeout(
        apply_meeting_room_calendar_style,
        1500
    );
}


function apply_meeting_room_calendar_style() {

    /*
     * Do not insert the stylesheet more than once.
     */
    if (
        document.getElementById(
            "esp-meeting-room-calendar-style"
        )
    ) {
        return;
    }


    const style = document.createElement("style");

    style.id = "esp-meeting-room-calendar-style";


    style.innerHTML = `

        /*
         * =====================================================
         * MAIN CALENDAR CONTAINER
         * =====================================================
         */

        #fc-calendar-wrapper {
            background: #ffffff;
            border: 1px solid #e1e8ef !important;
            border-radius: 14px !important;
            overflow: hidden;
            box-shadow:
                0 2px 8px
                rgba(15, 23, 42, 0.04);
        }


        /*
         * =====================================================
         * CALENDAR GRID
         * =====================================================
         */

        #fc-calendar-wrapper .fc-scrollgrid {
            border: none !important;
        }


        #fc-calendar-wrapper .fc-scrollgrid td,
        #fc-calendar-wrapper .fc-scrollgrid th {
            border-color: #e8edf2 !important;
        }


        /*
         * =====================================================
         * WEEKDAY HEADER
         * =====================================================
         */

        #fc-calendar-wrapper .fc-col-header-cell {
            background: #f4f8fb !important;
        }


        #fc-calendar-wrapper
        .fc-col-header-cell-cushion {

            display: block;

            padding: 13px 8px !important;

            color: #536473 !important;

            font-size: 11px !important;

            font-weight: 700 !important;

            text-transform: uppercase;

            letter-spacing: 0.5px;

            text-decoration: none !important;
        }


        /*
         * =====================================================
         * CALENDAR DAY CELLS
         * =====================================================
         */

        #fc-calendar-wrapper .fc-daygrid-day {
            background: #ffffff;

            transition:
                background 0.15s ease;
        }


        #fc-calendar-wrapper .fc-daygrid-day:hover {
            background: #f8fbfe !important;
        }


        #fc-calendar-wrapper
        .fc-daygrid-day-frame {

            min-height: 105px;
        }


        /*
         * =====================================================
         * DAY NUMBER
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-daygrid-day-number {

            margin: 6px;

            padding: 5px 7px;

            color: #34495e !important;

            font-size: 12px;

            font-weight: 600;

            text-decoration: none !important;

            border-radius: 7px;
        }


        /*
         * =====================================================
         * DAYS OUTSIDE CURRENT MONTH
         * =====================================================
         */

        #fc-calendar-wrapper .fc-day-other {
            background: #fafbfc !important;
        }


        #fc-calendar-wrapper
        .fc-day-other
        .fc-daygrid-day-number {

            color: #adb7c0 !important;
        }


        /*
         * =====================================================
         * TODAY
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-day-today {

            background: #f1f8ff !important;
        }


        #fc-calendar-wrapper
        .fc-day-today
        .fc-daygrid-day-number {

            background: #174a73 !important;

            color: #ffffff !important;

            min-width: 26px;

            text-align: center;
        }


        /*
         * =====================================================
         * EVENT CARDS
         * =====================================================
         */

        #fc-calendar-wrapper .fc-event {

            margin:
                2px
                5px !important;

            padding:
                4px
                6px !important;

            border: none !important;

            border-radius: 6px !important;

            cursor: pointer;

            overflow: hidden;

            transition:
                transform 0.15s ease,
                box-shadow 0.15s ease;
        }


        #fc-calendar-wrapper
        .fc-event:hover {

            transform: translateY(-1px);

            box-shadow:
                0 3px 8px
                rgba(15, 23, 42, 0.15);
        }


        /*
         * =====================================================
         * EVENT CONTENT
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-event-main {

            font-size: 11px !important;

            line-height: 1.4;

            font-weight: 500;
        }


        #fc-calendar-wrapper
        .fc-event-time {

            font-weight: 700 !important;
        }


        #fc-calendar-wrapper
        .fc-event-title {

            font-weight: 500 !important;

            overflow: hidden;

            text-overflow: ellipsis;
        }


        /*
         * =====================================================
         * DAY GRID EVENT
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-daygrid-event {

            white-space: normal !important;

            align-items: flex-start;
        }


        #fc-calendar-wrapper
        .fc-daygrid-event-dot {

            display: none;
        }


        /*
         * =====================================================
         * MORE EVENTS
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-daygrid-more-link {

            display: inline-block;

            margin:
                3px
                6px;

            padding:
                3px
                7px;

            color: #174a73 !important;

            background: #eef6fc;

            border-radius: 6px;

            font-size: 10px;

            font-weight: 700;

            text-decoration: none !important;
        }


        /*
         * =====================================================
         * WEEK / DAY TIME GRID
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-timegrid-slot {

            height: 40px;
        }


        #fc-calendar-wrapper
        .fc-timegrid-slot-label {

            color: #7b8794;

            font-size: 11px;
        }


        #fc-calendar-wrapper
        .fc-timegrid-axis {

            background: #fafbfc;
        }


        #fc-calendar-wrapper
        .fc-timegrid-now-indicator-line {

            border-color: #e74c3c;
        }


        #fc-calendar-wrapper
        .fc-timegrid-now-indicator-arrow {

            border-top-color: transparent;

            border-bottom-color: transparent;

            border-left-color: #e74c3c;
        }


        /*
         * =====================================================
         * SCROLLBAR
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-scroller::-webkit-scrollbar {

            width: 7px;

            height: 7px;
        }


        #fc-calendar-wrapper
        .fc-scroller::-webkit-scrollbar-thumb {

            background: #cbd5df;

            border-radius: 10px;
        }


        #fc-calendar-wrapper
        .fc-scroller::-webkit-scrollbar-track {

            background: transparent;
        }


        /*
         * =====================================================
         * POPOVER
         * =====================================================
         */

        #fc-calendar-wrapper
        .fc-popover {

            border: none !important;

            border-radius: 10px !important;

            box-shadow:
                0 8px 24px
                rgba(15, 23, 42, 0.15) !important;

            overflow: hidden;
        }


        #fc-calendar-wrapper
        .fc-popover-header {

            padding: 10px 12px;

            background: #f4f8fb;

            color: #34495e;

            font-weight: 600;
        }


        /*
         * =====================================================
         * MONTH / WEEK / DAY BUTTON AREA
         * Frappe controls outside FullCalendar wrapper
         * =====================================================
         */

        .page-container
        .calendar-view
        .btn {

            border-radius: 7px;
        }

    `;


    document.head.appendChild(style);
}


/*
 * =========================================================
 * Load styling
 * =========================================================
 */

load_meeting_room_calendar_style();
