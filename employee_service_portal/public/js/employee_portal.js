// ============================================================
// EMPLOYEE SERVICE PORTAL - MY REQUESTS OVERVIEW
// Reuses existing Employee Service Portal API
// ============================================================

(function () {
    const root = document.getElementById('esp-my-requests');

    if (!root) return;

    const fields = [
        'total',
        'pending',
        'in_progress',
        'completed'
    ];

    async function loadRequestCounts() {
        try {
            const response = await fetch(
                '/api/method/employee_service_portal.api.my_requests.get_my_request_counts',
                {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }

            const result = await response.json();
            const counts = result.message || {};

            fields.forEach(function (field) {
                const element = root.querySelector(
                    '[data-count="' + field + '"]'
                );

                if (element) {
                    element.textContent = counts[field] ?? 0;
                }
            });

        } catch (error) {
            console.error(
                'Unable to load My Requests Overview:',
                error
            );

            fields.forEach(function (field) {
                const element = root.querySelector(
                    '[data-count="' + field + '"]'
                );

                if (element) {
                    element.textContent = '—';
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            loadRequestCounts,
            { once: true }
        );
    } else {
        loadRequestCounts();
    }
})();

// ============================================================
// EMPLOYEE SERVICE PORTAL - CLICKABLE MY REQUESTS
// ============================================================

(function () {

    const root = document.getElementById('esp-my-requests');
    const modal = document.getElementById('esp-requests-modal');

    if (!root || !modal) return;

    const modalTitle = modal.querySelector('#esp-modal-title');
    const modalBody = modal.querySelector('.esp-modal-body');
    const closeButton = modal.querySelector('.esp-modal-close');
    const overlay = modal.querySelector('.esp-modal-overlay');

    const titles = {
        all: 'My Requests',
        pending: 'Pending Approval',
        in_progress: 'In Progress',
        completed: 'Completed'
    };

    function escapeHtml(value) {
        return String(value ?? '').replace(
            /[&<>"']/g,
            character => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[character])
        );
    }

    function getStatusClass(status) {

        if (status === 'Completed') {
            return 'green';
        }

        if ([
            'Cancelled',
            'Rejected',
            'Manager Rejected'
        ].includes(status)) {
            return 'red';
        }

        if ([
            'Booked',
            'IT Processing',
            'Manager Approved'
        ].includes(status)) {
            return 'blue';
        }

        if (status === 'Submitted') {
            return 'orange';
        }

        return 'gray';
    }

    function formatDate(value) {

        if (!value) return '';

        const date = new Date(
            String(value).replace(' ', 'T')
        );

        return Number.isNaN(date.getTime())
            ? String(value)
            : date.toLocaleDateString();
    }

    function openModal() {
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        closeButton.focus();
    }

    function closeModal() {
        modal.hidden = true;
        document.body.style.overflow = '';
    }

    function renderRequests(requests) {

        if (!requests.length) {
            modalBody.innerHTML = `
                <div style="padding:30px;text-align:center;color:#64748b;">
                    No requests found.
                </div>
            `;
            return;
        }

        let html = `
            <div style="overflow-x:auto;">
                <table class="esp-modal-table">
                    <thead>
                        <tr>
                            <th>Service</th>
                            <th>Request</th>
                            <th>Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        requests.forEach(function (row) {

            const status = row.status || '';

            html += `
                <tr class="esp-request-row"
                    data-doctype="${escapeHtml(row.doctype)}"
                    data-name="${escapeHtml(row.name)}"
                    tabindex="0">

                    <td>${escapeHtml(row.request_type)}</td>

                    <td>
                        <strong>${escapeHtml(row.title || row.name)}</strong>
                        <div style="font-size:12px;color:#64748b;">
                            ${escapeHtml(row.name)}
                        </div>
                    </td>

                    <td>
                        <span class="esp-status ${getStatusClass(status)}">
                            ${escapeHtml(status)}
                        </span>
                    </td>

                    <td>${escapeHtml(formatDate(row.creation))}</td>

                </tr>
            `;
        });

        html += '</tbody></table></div>';

        modalBody.innerHTML = html;
    }

    async function loadRequests(category) {

        modalTitle.textContent = titles[category] || 'My Requests';

        modalBody.innerHTML = `
            <div style="padding:30px;text-align:center;">
                Loading requests...
            </div>
        `;

        openModal();

        try {

            const params = new URLSearchParams({
                category: category,
                limit: '100'
            });

            const response = await fetch(
                '/api/method/employee_service_portal.api.my_requests.get_my_requests?' +
                params.toString(),
                {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }

            const result = await response.json();

            renderRequests(result.message || []);

        } catch (error) {

            console.error('Unable to load requests:', error);

            modalBody.innerHTML = `
                <div style="padding:25px;text-align:center;color:#dc2626;">
                    Unable to load requests. Please try again.
                </div>
            `;
        }
    }

    // --------------------------------------------------------
    // Overview card click handlers
    // --------------------------------------------------------

    root.querySelectorAll('.esp-request-card').forEach(function (card) {

        function activate() {
            loadRequests(card.dataset.category);
        }

        card.addEventListener('click', activate);

        card.addEventListener('keydown', function (event) {

            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                activate();
            }
        });
    });

    // --------------------------------------------------------
    // Open selected request in Frappe Desk
    // --------------------------------------------------------

    modalBody.addEventListener('click', function (event) {

        const row = event.target.closest('.esp-request-row');

        if (!row) return;

        const doctype = row.dataset.doctype;
        const name = row.dataset.name;

        if (!doctype || !name) return;

        const route = '/app/' +
            encodeURIComponent(
                doctype.toLowerCase().replace(/\s+/g, '-')
            ) +
            '/' +
            encodeURIComponent(name);

        window.espOpenMyRequestDetails(doctype, name);
    });

    // --------------------------------------------------------
    // Close modal
    // --------------------------------------------------------

    closeButton.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);

    document.addEventListener('keydown', function (event) {

        if (event.key === 'Escape' && !modal.hidden) {
            closeModal();
        }
    });

})();

// ============================================================
// EMPLOYEE SERVICE PORTAL - MY RECENT REQUESTS
// Reuses existing Workspace backend API
// ============================================================

(function () {

    function initializeRecentRequests() {

        const root = document.getElementById(
            'esp-my-recent-requests'
        );

        if (!root) return;

        const body = root.querySelector('.esp-recent-body');
        const viewAll = root.querySelector('.esp-view-all');

        if (!body) return;

        // ----------------------------------------------------
        // HTML escaping
        // ----------------------------------------------------

        function escapeHtml(value) {

            return String(value ?? '').replace(
                /[&<>"']/g,
                character => ({
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#39;'
                }[character])
            );
        }

        // ----------------------------------------------------
        // Status colours - preserved from existing Workspace
        // ----------------------------------------------------

        function getStatusClass(status) {

            const statusMap = {
                'DRAFT': 'esp-status-default',
                'Submitted': 'esp-status-pending',
                'Manager Approved': 'esp-status-approved',
                'IT Manager Approve': 'esp-status-approved',
                'IT Processing': 'esp-status-processing',
                'Implementer INFRA': 'esp-status-processing',
                'Booked': 'esp-status-processing',
                'Cancelled': 'esp-status-rejected',
                'Resubmission Required': 'esp-status-resubmission',
                'Completed': 'esp-status-completed',
                'Manager Rejected': 'esp-status-rejected',
                'Rejected': 'esp-status-rejected'
            };

            return statusMap[status] || 'esp-status-default';
        }

        // ----------------------------------------------------
        // Format date
        // ----------------------------------------------------

        function formatDate(value) {

            if (!value) return '';

            const date = new Date(
                String(value).replace(' ', 'T')
            );

            if (Number.isNaN(date.getTime())) {
                return String(value);
            }

            return date.toLocaleString();
        }

        // ----------------------------------------------------
        // Open request in existing Frappe Desk form
        // ----------------------------------------------------

        function openRequest(doctype, name) {

            if (!doctype || !name) return;

            const route =
                '/app/' +
                encodeURIComponent(
                    doctype.toLowerCase().replace(/\s+/g, '-')
                ) +
                '/' +
                encodeURIComponent(name);

            window.espOpenMyRequestDetails(doctype, name);
        }

        // ----------------------------------------------------
        // Render recent requests
        // ----------------------------------------------------

        function renderRequests(requests) {

            if (!requests.length) {

                body.innerHTML = `
                    <div class="esp-empty-state">

                        <div class="esp-empty-icon">
                            <svg viewBox="0 0 24 24"
                                 width="22"
                                 height="22"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8">
                                <path d="M9 11l3 3L22 4"></path>
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                            </svg>
                        </div>

                        <div class="esp-empty-content">
                            <div class="esp-empty-title">
                                No recent requests
                            </div>

                            <div class="esp-empty-description">
                                Your submitted service requests will appear here.
                            </div>
                        </div>

                    </div>
                `;

                return;
            }

            body.innerHTML = requests.map(function (request) {

                const status = request.status || '';

                return `
                    <div class="esp-recent-item"
                         role="button"
                         tabindex="0"
                         data-doctype="${escapeHtml(request.doctype)}"
                         data-name="${escapeHtml(request.name)}">

                        <div class="esp-recent-item-main">

                            <div class="esp-recent-request-type">
                                ${escapeHtml(request.request_type)}
                            </div>

                            <div class="esp-recent-request-id">
                                ${escapeHtml(request.name)}
                            </div>

                            <div class="esp-recent-date">
                                ${escapeHtml(formatDate(request.creation))}
                            </div>

                        </div>

                        <div class="esp-recent-status ${getStatusClass(status)}">
                            ${escapeHtml(status)}
                        </div>

                    </div>
                `;

            }).join('');
        }

        // ----------------------------------------------------
        // Load latest five requests
        // ----------------------------------------------------

        async function loadRecentRequests() {

            try {

                const response = await fetch(
                    '/api/method/employee_service_portal.api.recent_requests.get_my_recent_requests?limit=5',
                    {
                        method: 'GET',
                        credentials: 'same-origin',
                        headers: {
                            'Accept': 'application/json'
                        }
                    }
                );

                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }

                const result = await response.json();

                renderRequests(result.message || []);

            } catch (error) {

                console.error(
                    'Unable to load recent requests:',
                    error
                );

                body.innerHTML = `
                    <div class="esp-empty-state">
                        <div class="esp-empty-content">
                            <div class="esp-empty-title">
                                Unable to load recent requests
                            </div>
                            <div class="esp-empty-description">
                                Please refresh the page and try again.
                            </div>
                        </div>
                    </div>
                `;
            }
        }

        // ----------------------------------------------------
        // Click a recent request
        // ----------------------------------------------------

        body.addEventListener('click', function (event) {

            const item = event.target.closest('.esp-recent-item');

            if (!item) return;

            openRequest(
                item.dataset.doctype,
                item.dataset.name
            );
        });

        body.addEventListener('keydown', function (event) {

            if (event.key !== 'Enter' && event.key !== ' ') {
                return;
            }

            const item = event.target.closest('.esp-recent-item');

            if (!item) return;

            event.preventDefault();

            openRequest(
                item.dataset.doctype,
                item.dataset.name
            );
        });

        // ----------------------------------------------------
        // View All - open existing My Requests Overview modal
        // ----------------------------------------------------

        if (viewAll) {

            viewAll.addEventListener('click', function () {

                const allRequestsCard = document.querySelector(
                    '#esp-my-requests .esp-request-card[data-category="all"]'
                );

                if (allRequestsCard) {
                    allRequestsCard.click();
                }
            });
        }

        loadRecentRequests();
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            initializeRecentRequests,
            { once: true }
        );
    } else {
        initializeRecentRequests();
    }

})();

/* =========================================================
   EMPLOYEE SERVICE PORTAL
   MEETING ROOM SCHEDULER - WEBSITE VERSION
   ========================================================= */

(function () {
    "use strict";

    const root = document.getElementById("esp-meeting-scheduler");

    if (!root || root.dataset.initialized === "1") {
        return;
    }

    root.dataset.initialized = "1";

    const START_HOUR = 8;
    const END_HOUR = 20;
    const HOUR_WIDTH = 115;
    const TOTAL_HOURS = END_HOUR - START_HOUR;

    // Use the actual new-booking route already configured
    // in your Employee Services card.
    const BOOKING_FORM_URL = "/meeting-room-booking-form/new";

    let selectedDate = localDateString(new Date());
    let loadSequence = 0;

    const grid = root.querySelector(".esp-sch-grid");
    const loading = root.querySelector(".esp-sch-loading");
    const scroll = root.querySelector(".esp-sch-scroll");
    const dateLabel = root.querySelector(".esp-sch-date");

    if (!grid || !loading || !scroll || !dateLabel) {
        console.error("Meeting scheduler HTML is incomplete.");
        return;
    }

    /* =====================================================
       DATE HELPERS
       ===================================================== */

    function localDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseDate(value) {
        const parts = value.split("-").map(Number);
        return new Date(parts[0], parts[1] - 1, parts[2]);
    }

    function changeDate(days) {
        const date = parseDate(selectedDate);
        date.setDate(date.getDate() + days);
        selectedDate = localDateString(date);
        loadSchedule();
    }

    function formatDate(value) {
        return parseDate(value).toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function formatHour(hour) {
        const period = hour >= 12 ? "PM" : "AM";
        const display = hour % 12 || 12;
        return `${display} ${period}`;
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[character];
        });
    }

    function parseDateTime(value) {
        if (!value) return new Date(NaN);

        // Frappe datetime values normally use:
        // YYYY-MM-DD HH:mm:ss
        const normalized = String(value).replace(" ", "T");
        return new Date(normalized);
    }

    function formatTime(date) {
        if (Number.isNaN(date.getTime())) return "--:--";

        return [
            String(date.getHours()).padStart(2, "0"),
            String(date.getMinutes()).padStart(2, "0")
        ].join(":");
    }

    /* =====================================================
       CONTROLS
       ===================================================== */

    root.querySelector(".esp-prev-day")?.addEventListener("click", function () {
        changeDate(-1);
    });

    root.querySelector(".esp-next-day")?.addEventListener("click", function () {
        changeDate(1);
    });

    root.querySelector(".esp-sch-today")?.addEventListener("click", function () {
        selectedDate = localDateString(new Date());
        loadSchedule();
    });

    root.querySelector(".esp-sch-book")?.addEventListener("click", function () {
        window.location.href = BOOKING_FORM_URL;
    });

    /* =====================================================
       LOAD SCHEDULE
       ===================================================== */

    async function loadSchedule() {
        const requestNumber = ++loadSequence;

        dateLabel.textContent = formatDate(selectedDate);
        loading.style.display = "block";
        loading.textContent = "Loading meeting rooms...";
        grid.innerHTML = "";

        const url =
            "/api/method/employee_service_portal.api.meeting_room.get_room_schedule" +
            "?schedule_date=" +
            encodeURIComponent(selectedDate);

        try {
            const response = await fetch(url, {
                method: "GET",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();

            if (requestNumber !== loadSequence) return;

            if (result.exc) {
                throw new Error("Server rejected the schedule request.");
            }

            const data = result.message;

            if (!data || !Array.isArray(data.rooms)) {
                throw new Error("Invalid room schedule response.");
            }

            loading.style.display = "none";
            renderSchedule(data);

        } catch (error) {
            if (requestNumber !== loadSequence) return;

            console.error("Meeting scheduler:", error);
            loading.style.display = "block";
            loading.textContent = "Unable to load meeting room schedule.";
        }
    }

    /* =====================================================
       BUILD SCHEDULE
       ===================================================== */

    function renderSchedule(data) {
        const groups = {};

        data.rooms.forEach(function (room) {
            const fullName = room.room_display_name || room.name;
            const floor = getFloorName(fullName);

            if (!groups[floor]) {
                groups[floor] = [];
            }

            groups[floor].push(room);
        });

        let html = buildTimeHeader();

        Object.keys(groups).sort().forEach(function (floor) {
            html += `
                <div class="esp-floor-row">
                    <div class="esp-floor-title">
                        ${escapeHTML(floor)}
                    </div>
                    <div class="esp-floor-fill"></div>
                </div>
            `;

            groups[floor].forEach(function (room) {
                html += buildRoomRow(room);
            });
        });

        grid.innerHTML = html;

        bindBookingClicks();
        bindEmptySlotClicks();
        addNowLine();
        scrollToCurrentTime();
    }

    function buildTimeHeader() {
        let html = `
            <div class="esp-time-row">
                <div class="esp-time-room">Meeting Room</div>
        `;

        for (let hour = START_HOUR; hour < END_HOUR; hour++) {
            html += `
                <div class="esp-hour">
                    ${formatHour(hour)}
                </div>
            `;
        }

        html += "</div>";
        return html;
    }

    function getFloorName(roomName) {
        const match = String(roomName).match(/LEVEL\s+\d+/i);
        return match ? match[0].toUpperCase() : "OTHER ROOMS";
    }

    function cleanRoomName(roomName) {
        return String(roomName)
            .replace(/^LEVEL\s+\d+\s*-\s*/i, "")
            .trim();
    }

    function buildRoomRow(room) {
        const fullName = room.room_display_name || room.name;
        const roomName = escapeHTML(cleanRoomName(fullName));
        const roomId = escapeHTML(room.name);

        const bookings = Array.isArray(room.bookings) ? room.bookings : [];

        const activeBookings = bookings.filter(function (booking) {
            return booking.status !== "Cancelled";
        });

        const availability = activeBookings.length
            ? `${activeBookings.length} booking${activeBookings.length > 1 ? "s" : ""}`
            : "Available";

        let html = `
            <div class="esp-room-row">
                <div class="esp-room-cell">
                    <div class="esp-room-name">${roomName}</div>

                    <div class="esp-room-meta">
                        <span class="esp-room-capacity">
                            👥 ${escapeHTML(room.capacity || "-")}
                        </span>

                        <span class="esp-room-status">
                            ${escapeHTML(availability)}
                        </span>
                    </div>
                </div>

                <div class="esp-room-track esp-bookable-track"
                     data-room="${roomId}">
        `;

        bookings.forEach(function (booking) {
            html += buildBooking(booking);
        });

        html += `
                </div>
            </div>
        `;

        return html;
    }

    /* =====================================================
       BOOKING CARDS
       ===================================================== */

    function getBookingPosition(booking) {
        const start = parseDateTime(booking.start_datetime);
        const end = parseDateTime(booking.end_datetime);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
        ) {
            return null;
        }

        const day = parseDate(selectedDate);

        const scheduleStart = new Date(day);
        scheduleStart.setHours(START_HOUR, 0, 0, 0);

        const scheduleEnd = new Date(day);
        scheduleEnd.setHours(END_HOUR, 0, 0, 0);

        if (end <= scheduleStart || start >= scheduleEnd) {
            return null;
        }

        const visibleStart = new Date(Math.max(start, scheduleStart));
        const visibleEnd = new Date(Math.min(end, scheduleEnd));

        const startMinutes = (visibleStart - scheduleStart) / 60000;
        const durationMinutes = (visibleEnd - visibleStart) / 60000;

        return {
            left: startMinutes * HOUR_WIDTH / 60,
            width: Math.max(durationMinutes * HOUR_WIDTH / 60, 35)
        };
    }

    function buildBooking(booking) {
        const position = getBookingPosition(booking);

        if (!position) return "";

        const status = String(booking.status || "Booked").toLowerCase();

        let title = "Reserved";

        if (booking.status === "Cancelled") {
            title = "Cancelled";
        } else if (booking.is_mine) {
            title = booking.meeting_title || booking.name;
        }

        const start = parseDateTime(booking.start_datetime);
        const end = parseDateTime(booking.end_datetime);

        const startText = formatTime(start);
        const endText = formatTime(end);

        return `
            <div class="esp-booking ${escapeHTML(status)} ${booking.is_mine ? "mine" : ""}"
                 data-name="${escapeHTML(booking.name)}"
                 data-mine="${booking.is_mine ? "1" : "0"}"
                 data-status="${escapeHTML(status)}"
                 title="${escapeHTML(title)} | ${startText} - ${endText}"
                 style="left:${position.left}px;width:${position.width}px;">

                <div class="esp-booking-title">
                    ${escapeHTML(title)}
                </div>

                <div class="esp-booking-time">
                    ${startText} - ${endText}
                </div>
            </div>
        `;
    }

    /* =====================================================
   BOOKING CLICK - AVAILABILITY WARNING
   ===================================================== */

function bindBookingClicks() {

    root.querySelectorAll(".esp-booking").forEach(function(element) {

        element.addEventListener("click", function(event) {

            event.preventDefault();
            event.stopPropagation();

            const name = element.dataset.name;
            const status = element.dataset.status;
            const isMine = element.dataset.mine === "1";

            // Cancelled booking
            if (status === "cancelled") {

                alert(
                    "This booking has been cancelled. " +
                    "You may select this time slot if it is available."
                );

                return;
            }

            // Own booking
            if (isMine) {

                window.location.href =
                    "/app/meeting-room-booking/" +
                    encodeURIComponent(name);

                return;
            }

            // Another employee's booking
            if (status === "booked") {

                alert(
                    "Meeting Room Already Booked.\n\n" +
                    "This meeting room is reserved during the selected time. " +
                    "Please choose another available time slot or room."
                );

                return;
            }

            // Completed booking
            if (status === "completed") {

                alert(
                    "This meeting room booking has already been completed."
                );

                return;
            }

            alert(
                "This meeting room is unavailable during the selected time."
            );

        });
    });
}

    /* =====================================================
       EMPTY SLOT CLICK
       ===================================================== */

    function bindEmptySlotClicks() {
        root.querySelectorAll(".esp-bookable-track").forEach(function (track) {
            track.addEventListener("click", function (event) {
                if (event.target.closest(".esp-booking")) return;

                const room = track.dataset.room;
                if (!room) return;

                const rect = track.getBoundingClientRect();

                let x = event.clientX - rect.left;
                x = Math.max(0, Math.min(x, TOTAL_HOURS * HOUR_WIDTH));

                const minutesFromStart = x / HOUR_WIDTH * 60;

                const maxStartMinutes = TOTAL_HOURS * 60 - 60;

                const snappedMinutes = Math.max(
                    0,
                    Math.min(
                        Math.round(minutesFromStart / 30) * 30,
                        maxStartMinutes
                    )
                );

                const start = parseDate(selectedDate);
                start.setHours(START_HOUR, 0, 0, 0);
                start.setMinutes(start.getMinutes() + snappedMinutes);

                const end = new Date(start.getTime() + 60 * 60000);
                
                // Check whether the selected time overlaps an existing booking.
const selectedStart = start.getTime();
const selectedEnd = end.getTime();

const existingBookings = track.querySelectorAll(
    ".esp-booking:not(.cancelled)"
);

let hasConflict = false;

existingBookings.forEach(function(booking) {

    const bookingLeft = parseFloat(booking.style.left);
    const bookingWidth = parseFloat(booking.style.width);

    if (
        !Number.isFinite(bookingLeft) ||
        !Number.isFinite(bookingWidth)
    ) {
        return;
    }

    // Convert booking position into timeline minutes.
    const bookingStartMinutes =
        (bookingLeft / HOUR_WIDTH) * 60;

    const bookingEndMinutes =
        ((bookingLeft + bookingWidth) / HOUR_WIDTH) * 60;

    const dayStart = parseDate(selectedDate);
    dayStart.setHours(START_HOUR, 0, 0, 0);

    const existingStart =
        dayStart.getTime() + bookingStartMinutes * 60000;

    const existingEnd =
        dayStart.getTime() + bookingEndMinutes * 60000;

    // Overlap rule:
    // Selected Start < Existing End
    // AND Selected End > Existing Start
    if (
        selectedStart < existingEnd &&
        selectedEnd > existingStart
    ) {
        hasConflict = true;
    }
});

if (hasConflict) {
    alert(
        "This meeting room is already booked during the selected time. " +
        "Please choose another available time slot."
    );
    return;
}

// Prevent booking past dates or times.
const now = new Date();

if (start <= now) {
    alert(
        "You cannot book a meeting room for a past date or time. " +
        "Please select an available future time slot."
    );
    return;
}

openSlotBookingDialog(room, start, end);
            });
        });
    }

    /* =====================================================
       WEBSITE BOOKING DIALOG
       ===================================================== */

    function openSlotBookingDialog(room, start, end) {
        const existing = document.getElementById("esp-booking-dialog");

        if (existing) existing.remove();

        const overlay = document.createElement("div");
        overlay.id = "esp-booking-dialog";

        overlay.style.cssText = `
            position:fixed;
            inset:0;
            background:rgba(15,23,42,0.55);
            z-index:99999;
            display:flex;
            align-items:center;
            justify-content:center;
            padding:20px;
        `;

        overlay.innerHTML = `
            <div style="
                width:100%;
                max-width:460px;
                background:white;
                border-radius:16px;
                padding:24px;
                box-shadow:0 20px 60px rgba(0,0,0,.2);
            ">
                <h3 style="margin:0 0 8px;font-size:19px;">
                    Book Meeting Room
                </h3>

                <p style="color:#64748b;font-size:13px;">
                    ${escapeHTML(room)}
                </p>

                <label style="display:block;margin:16px 0 6px;">
                    Start Date & Time
                </label>

                <input type="datetime-local"
                       id="esp-booking-start"
                       style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;">

                <label style="display:block;margin:16px 0 6px;">
                    End Date & Time
                </label>

                <input type="datetime-local"
                       id="esp-booking-end"
                       style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;">

                <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:24px;">
                    <button type="button" id="esp-booking-cancel"
                            style="padding:10px 16px;border:1px solid #cbd5e1;border-radius:8px;background:white;">
                        Cancel
                    </button>

                    <button type="button" id="esp-booking-continue"
                            style="padding:10px 16px;border:0;border-radius:8px;background:#2563eb;color:white;">
                        Continue to Booking
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        function inputDateTime(date) {
            return (
                localDateString(date) +
                "T" +
                String(date.getHours()).padStart(2, "0") +
                ":" +
                String(date.getMinutes()).padStart(2, "0")
            );
        }

        overlay.querySelector("#esp-booking-start").value = inputDateTime(start);
        overlay.querySelector("#esp-booking-end").value = inputDateTime(end);

        function closeDialog() {
            overlay.remove();
        }

        overlay.querySelector("#esp-booking-cancel")
            .addEventListener("click", closeDialog);

        overlay.addEventListener("click", function (event) {
            if (event.target === overlay) closeDialog();
        });

        overlay.querySelector("#esp-booking-continue")
            .addEventListener("click", function () {
                const startValue = overlay.querySelector("#esp-booking-start").value;
                const endValue = overlay.querySelector("#esp-booking-end").value;

                const startDate = new Date(startValue);
                const endDate = new Date(endValue);

                if (
                    !startValue ||
                    !endValue ||
                    Number.isNaN(startDate.getTime()) ||
                    Number.isNaN(endDate.getTime())
                ) {
                    alert("Please enter a valid booking time.");
                    return;
                }

                if (endDate <= startDate) {
                    alert("End Date & Time must be later than Start Date & Time.");
                    return;
                }

                // The Desk form remains responsible for final
                // validation and saving.
                //
                // Website pages cannot use frappe.route_options
                // to populate a new Desk document directly.
                //
                // Save the selection temporarily for the
                // next integration step.
                sessionStorage.setItem(
                    "esp_pending_room_booking",
                    JSON.stringify({
                        meeting_room: room,
                        start_datetime: startValue.replace("T", " ") + ":00",
                        end_datetime: endValue.replace("T", " ") + ":00"
                    })
                );

                window.location.href = BOOKING_FORM_URL;
            });
    }

    /* =====================================================
       CURRENT TIME INDICATOR
       ===================================================== */

    function addNowLine() {
        if (selectedDate !== localDateString(new Date())) return;

        const now = new Date();

        const start = new Date(now);
        start.setHours(START_HOUR, 0, 0, 0);

        const end = new Date(now);
        end.setHours(END_HOUR, 0, 0, 0);

        if (now < start || now > end) return;

        const minutes = (now - start) / 60000;
        const left = minutes * HOUR_WIDTH / 60;

        root.querySelectorAll(".esp-room-track").forEach(function (track) {
            const line = document.createElement("div");
            line.className = "esp-now-line";
            line.style.left = `${left}px`;
            track.appendChild(line);
        });
    }

    /* =====================================================
       SCROLL TO CURRENT TIME
       ===================================================== */

    function scrollToCurrentTime() {
        if (selectedDate !== localDateString(new Date())) return;

        const now = new Date();
        const start = new Date(now);
        start.setHours(START_HOUR, 0, 0, 0);

        const minutes = Math.max(0, (now - start) / 60000);
        const position = minutes * HOUR_WIDTH / 60;

        setTimeout(function () {
            scroll.scrollLeft = Math.max(0, position - 250);
        }, 100);
    }

    /* =====================================================
       INITIALISE
       ===================================================== */

    loadSchedule();

})();

/* =====================================================
   MY RECENT REQUESTS - EXPAND / COLLAPSE
   ===================================================== */

(function () {
    function initRecentRequestsToggle() {
        const section = document.querySelector(".esp-recent-requests");
        if (!section) return;

        const header = section.querySelector(".esp-recent-header");
        if (!header) return;

        // Prevent duplicate event listeners
        if (header.dataset.toggleInitialized === "1") return;
        header.dataset.toggleInitialized = "1";

        // Allow keyboard navigation
        header.setAttribute("role", "button");
        header.setAttribute("tabindex", "0");
        header.setAttribute(
    "aria-expanded",
    String(!section.classList.contains("esp-collapsed"))
);

        function toggleRecentRequests() {
            const collapsed = section.classList.toggle("esp-collapsed");

            header.setAttribute(
                "aria-expanded",
                String(!collapsed)
            );
        }

        header.addEventListener("click", function (event) {

            // Preserve View All button functionality
            if (event.target.closest(".esp-view-all")) {
                return;
            }

            toggleRecentRequests();
        });

        header.addEventListener("keydown", function (event) {

            if (event.target !== header) return;

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleRecentRequests();
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initRecentRequestsToggle
        );
    } else {
        initRecentRequestsToggle();
    }
})();

/* =========================================================
   EMPLOYEE SERVICE PORTAL
   IT MANAGER DASHBOARD
   WEB PAGE INTEGRATION
   ========================================================= */

(function () {
    "use strict";

    const API = "employee_service_portal.api.it_dashboard";

    function initializeITDashboard() {

        const container = document.getElementById(
            "esp-it-dashboard-container"
        );

        if (!container) return;

        if (container.dataset.initialized === "1") return;

        const root = container.querySelector(".esp-it-dashboard");

        if (!root) {
            console.warn("IT Dashboard HTML not found.");
            return;
        }

        if (!window.frappe || !frappe.call) {
            console.warn("Frappe API unavailable.");
            return;
        }

        container.dataset.initialized = "1";

        const launcher = root.querySelector(".esp-it-launcher");
        const toggle = root.querySelector(".esp-it-dashboard-toggle");
        const panel = root.querySelector(".esp-it-dashboard-panel");
        const loading = root.querySelector(".esp-it-loading");
        const content = root.querySelector(".esp-it-content");

        let dashboardLoaded = false;

        /* =============================================
           FILTERS
           ============================================= */

        function getFilters() {

            const fields = {
                request_service: "[data-filter-service]",
                status: "[data-filter-status]",
                request_id: "[data-filter-request]",
                employee: "[data-filter-employee]",
                department: "[data-filter-department]",
                date_from: "[data-filter-date-from]",
                date_to: "[data-filter-date-to]"
            };

            const filters = {};

            Object.entries(fields).forEach(([key, selector]) => {

                const element = root.querySelector(selector);

                filters[key] = element
                    ? element.value.trim()
                    : "";

            });

            return filters;
        }

        /* =============================================
           STATUS OPTIONS
           ============================================= */

        function updateStatusOptions() {

            const service = root.querySelector(
                "[data-filter-service]"
            );

            const status = root.querySelector(
                "[data-filter-status]"
            );

            if (!service || !status) return;

            const options = {

                "VPN ACCESS REQUEST": [
                    "DRAFT",
                    "Submitted",
                    "Manager Approved",
                    "Manager Rejected",
                    "IT Processing",
                    "Completed",
                    "Resubmission Required",
                    "Rejected"
                ],

                "MEETING ROOM BOOKING": [
                    "Booked",
                    "Completed",
                    "Cancelled"
                ],

                "SHARED FOLDER REQUEST": [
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
            };

            const selected = status.value;

            const statuses = service.value
                ? options[service.value] || []
                : [...new Set(Object.values(options).flat())];

            status.innerHTML =
                '<option value="">All Status</option>';

            statuses.forEach(value => {

                const option = document.createElement("option");

                option.value = value;
                option.textContent = value;

                status.appendChild(option);

            });

            if (statuses.includes(selected)) {
                status.value = selected;
            }
        }

        /* =============================================
           KPI VALUES
           ============================================= */

        function setValue(selector, value) {

            const element = root.querySelector(selector);

            if (!element) return;

            element.textContent = Number(
                value || 0
            ).toLocaleString();
        }

        /* =============================================
           DEPARTMENT FILTER
           ============================================= */

        function populateDepartments(departments) {

            const select = root.querySelector(
                "[data-filter-department]"
            );

            if (!select) return;

            const selected = select.value;

            select.innerHTML =
                '<option value="">All Departments</option>';

            (departments || []).forEach(department => {

                const option = document.createElement("option");

                option.value = department;
                option.textContent = department;

                select.appendChild(option);

            });

            if ((departments || []).includes(selected)) {
                select.value = selected;
            }
        }

        /* =============================================
           REQUEST TABLE
           ============================================= */

        function renderRequests(requests) {

            const tbody = root.querySelector(
                "[data-it-request-table]"
            );

            if (!tbody) return;

            tbody.innerHTML = "";

            if (!requests || !requests.length) {

                const row = document.createElement("tr");
                const cell = document.createElement("td");

                cell.colSpan = 5;
                cell.textContent = "No service requests found.";
                cell.style.textAlign = "center";
                cell.style.padding = "24px";

                row.appendChild(cell);
                tbody.appendChild(row);

                return;
            }

            requests.forEach(request => {

                const row = document.createElement("tr");

                const name = request.name || "";
                const employee = request.employee_name || "-";
                const department = request.employee_department || "-";
                const status = request.status ||
                    request.workflow_state || "-";

                const modified = request.modified
                    ? String(request.modified).slice(0, 16)
                    : "-";

                const values = [
                    name,
                    employee,
                    department,
                    status,
                    modified
                ];

                values.forEach((value, index) => {

                    const cell = document.createElement("td");

                    if (index === 0) {

                        const link = document.createElement("a");

                        link.href = "#";
                        link.textContent = value;
                        link.className = "esp-it-request-link";

                        link.addEventListener("click", function (event) {

                            event.preventDefault();

                            const doctype = request.request_service;

                            if (!doctype || !name) return;

                            window.location.href =
                                "/app/" +
                                frappe.router.slug(doctype) +
                                "/" +
                                encodeURIComponent(name);
                        });

                        cell.appendChild(link);

                    } else {

                        cell.textContent = value;

                        if (index === 3) {
                            cell.classList.add("esp-it-status");
                        }
                    }

                    row.appendChild(cell);

                });

                tbody.appendChild(row);

            });
        }

        /* =============================================
           RENDER DASHBOARD
           ============================================= */

        function renderDashboard(data) {

            const vpn = data.vpn || {};
            const room = data.meeting_room || {};
            const folder = data.shared_folder || {};

            const values = {

                "[data-vpn-manager-approved]": vpn.manager_approved,
                "[data-vpn-processing]": vpn.it_processing,
                "[data-vpn-submitted]": vpn.submitted,
                "[data-vpn-completed]": vpn.completed,
                "[data-vpn-rejected]": vpn.rejected,
                "[data-vpn-total]": vpn.total,

                "[data-room-today]": room.today,
                "[data-room-booked]": room.booked,
                "[data-room-completed]": room.completed,
                "[data-room-cancelled]": room.cancelled,
                "[data-room-total]": room.total,
                "[data-active-rooms]": data.active_rooms,

                "[data-folder-submitted]": folder.submitted,
                "[data-folder-it-approved]": folder.it_manager_approve,
                "[data-folder-processing]": folder.it_processing,
                "[data-folder-infra]": folder.implementer_infra,
                "[data-folder-completed]": folder.completed,
                "[data-folder-total]": folder.total

            };

            Object.entries(values).forEach(([selector, value]) => {
                setValue(selector, value);
            });

            const count = root.querySelector("[data-filter-count]");

            if (count) {

                const total = Number(data.filtered_total || 0);

                count.textContent =
                    total.toLocaleString() +
                    (total === 1 ? " record" : " records");
            }

            const generated = root.querySelector(".esp-it-generated");

            if (generated) {
                generated.textContent =
                    "Updated " + (data.generated_at || "just now");
            }

            populateDepartments(data.departments || []);

            renderRequests(data.pending_vpn || []);
        }

        /* =============================================
           LOAD DASHBOARD
           ============================================= */

        function loadDashboard() {

            if (loading) {
                loading.style.display = "block";
                loading.textContent = "Loading IT Manager Dashboard...";
            }

            if (content) {
                content.style.display = "none";
            }

            frappe.call({

                method: API + ".get_it_dashboard",

                args: getFilters(),

                callback: function (response) {

                    if (!response.message) {

                        if (loading) {
                            loading.textContent =
                                "Unable to retrieve dashboard data.";
                        }

                        return;
                    }

                    renderDashboard(response.message);

                    if (loading) {
                        loading.style.display = "none";
                    }

                    if (content) {
                        content.style.display = "block";
                    }
                },

                error: function () {

                    if (loading) {
                        loading.textContent =
                            "Unable to load IT Manager Dashboard.";
                    }
                }
            });
        }

        /* =============================================
           EXCEL EXPORT
           ============================================= */

        const exportButton = root.querySelector(".esp-it-export");

        if (exportButton) {

            exportButton.addEventListener("click", function () {

                const params = new URLSearchParams();

                Object.entries(getFilters()).forEach(([key, value]) => {

                    if (value) {
                        params.append(key, value);
                    }

                });

                window.location.href =
                    "/api/method/" +
                    API +
                    ".export_it_dashboard?" +
                    params.toString();
            });
        }

        /* =============================================
           APPLY FILTERS
           ============================================= */

        const applyButton = root.querySelector(
            ".esp-it-filter-apply"
        );

        if (applyButton) {

            applyButton.addEventListener("click", loadDashboard);
        }

        /* =============================================
           RESET FILTERS
           ============================================= */

        const resetButton = root.querySelector(
            ".esp-it-filter-reset"
        );

        if (resetButton) {

            resetButton.addEventListener("click", function () {

                root.querySelectorAll(
                    ".esp-it-filter-grid input, .esp-it-filter-grid select"
                ).forEach(element => {
                    element.value = "";
                });

                updateStatusOptions();
                loadDashboard();
            });
        }

        /* =============================================
           SERVICE FILTER
           ============================================= */

        const serviceFilter = root.querySelector(
            "[data-filter-service]"
        );

        if (serviceFilter) {

            serviceFilter.addEventListener(
                "change",
                updateStatusOptions
            );

            updateStatusOptions();
        }

        /* =============================================
           ENTER KEY
           ============================================= */

        root.querySelectorAll(
            "[data-filter-request], [data-filter-employee]"
        ).forEach(input => {

            input.addEventListener("keydown", function (event) {

                if (event.key === "Enter") {

                    event.preventDefault();
                    loadDashboard();
                }
            });
        });

        /* =============================================
           VIEW ALL
           ============================================= */

        const viewAll = root.querySelector(".esp-it-view-all");

        if (viewAll) {

            viewAll.addEventListener("click", function () {

                window.location.href =
                    "/app/vpn-access-request";
            });
        }

        /* =============================================
           OPEN / CLOSE DASHBOARD
           ============================================= */

        if (toggle && panel) {

            toggle.addEventListener("click", function () {

                const isOpen = panel.style.display !== "none";

                if (isOpen) {

                    panel.style.display = "none";

                    toggle.textContent = "Open Dashboard";

                    toggle.setAttribute("aria-expanded", "false");

                } else {

                    panel.style.display = "block";

                    toggle.textContent = "Close Dashboard";

                    toggle.setAttribute("aria-expanded", "true");

                    if (!dashboardLoaded) {

                        dashboardLoaded = true;

                        loadDashboard();
                    }
                }
            });
        }

        /* =============================================
           SERVER-SIDE ACCESS VERIFICATION
           ============================================= */

        frappe.call({

            method: API + ".get_it_dashboard",

            args: {},

            callback: function (response) {

                if (!response.message) return;

                container.style.display = "block";

                if (launcher) {
                    launcher.style.display = "flex";
                }

                if (panel) {
                    panel.style.display = "none";
                }

                console.log("ESP IT Manager Dashboard initialized.");
            },

            error: function () {

                container.style.display = "none";

                console.info(
                    "IT Manager Dashboard access unavailable."
                );
            }
        });
    }

    /* =============================================
       INITIALIZATION
       ============================================= */

    // IT Manager Dashboard initialization disabled.
    // Dashboard will be moved to a separate Web Page.
    // initializeITDashboard();

})();



// ============================================================
// EMPLOYEE SERVICE PORTAL - MANAGER APPROVALS
// ============================================================

(function () {
    "use strict";

    function initializeManagerApprovals() {
        // Legacy panel disabled: replaced by unified Action Center.
        return;
        const root = document.getElementById("esp-manager-approvals");

        if (!root || root.dataset.initialized === "1") {
            return;
        }

        root.dataset.initialized = "1";

        const toggle = root.querySelector(".esp-manager-toggle");
        const panel = root.querySelector(".esp-manager-panel");
        const count = root.querySelector("[data-manager-count]");
        const tbody = root.querySelector("[data-manager-requests]");

        const apiUrl =
            "/api/method/employee_service_portal.api.manager_approvals.get_my_approval_queues";

        let requests = [];

        function renderRequests() {
            tbody.replaceChildren();

            if (!requests.length) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");

                cell.colSpan = 6;
                cell.textContent = "No pending approvals.";

                row.appendChild(cell);
                tbody.appendChild(row);
                return;
            }

            requests.forEach(function (request) {
                const row = document.createElement("tr");

                [
                    request.name,
                    request.service,
                    request.role,
                    request.workflow_state,
                    request.assigned_user || "—"
                ].forEach(function (value) {
                    const cell = document.createElement("td");
                    cell.textContent = value || "-";
                    row.appendChild(cell);
                });

                const actionCell = document.createElement("td");
                const link = document.createElement("a");

                link.textContent = "Review Request";
                link.className = "esp-manager-review";
                link.href = "#";
                link.dataset.requestName = request.name;

                link.addEventListener("click", function (event) {
                    event.preventDefault();
                    if (request.doctype === "VPN ACCESS REQUEST") {
                        window.dispatchEvent(
                            new CustomEvent("esp:manager-review", {
                                detail: { name: request.name }
                            })
                        );
                    } else {
                        window.dispatchEvent(
                            new CustomEvent("esp:shared-review", {
                                detail: {
                                    service: request.service,
                                    doctype: request.doctype,
                                    name: request.name,
                                    role: "MANAGER",
                                    state: request.workflow_state
                                }
                            })
                        );
                    }
                });

                actionCell.appendChild(link);
                row.appendChild(actionCell);
                tbody.appendChild(row);
            });
        }

        async function loadApprovals() {
            try {
                const response = await fetch(apiUrl, {
                    method: "GET",
                    credentials: "same-origin",
                    headers: {
                        "Accept": "application/json"
                    }
                });

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const result = await response.json();
                const queues = result.message || [];

                requests = queues
                    .filter(q => q.role === "MANAGER")
                    .flatMap(q => (q.requests || []).map(r => ({
                        name: r.name,
                        service: q.title,
                        doctype: q.doctype,
                        role: q.role,
                        workflow_state: r.workflow_state,
                        assigned_user: r.assigned_user
                    })));

                count.textContent = requests.length;

                root.style.display = "block";

                renderRequests();

            } catch (error) {
                console.info("Manager Approvals unavailable:", error);
                root.style.display = "none";
            }
        }

        if (toggle && panel) {
            toggle.addEventListener("click", function () {
                const opening = panel.hidden;

                panel.hidden = !opening;

                toggle.textContent = opening
                    ? "Close Approvals"
                    : "Open Approvals";

                toggle.setAttribute(
                    "aria-expanded",
                    String(opening)
                );

                if (opening) {
                    loadApprovals();
                }
            });
        }

        loadApprovals();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeManagerApprovals,
            { once: true }
        );
    } else {
        initializeManagerApprovals();
    }
})();



// MANAGER VPN REVIEW MODAL
(function () {
    const modal = document.getElementById("esp-manager-review-modal");
    if (!modal) return;

    const details = document.getElementById("esp-manager-review-details");
    const actions = modal.querySelector(".esp-manager-review-actions");
    const close = modal.querySelector(".esp-manager-review-close");
    const overlay = modal.querySelector(".esp-modal-overlay");

    function closeModal() {
        modal.hidden = true;
    }

    close.addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);

    window.addEventListener("esp:manager-review", async function (event) {
        const name = event.detail.name;

        modal.hidden = false;
        actions.hidden = true;
        details.textContent = "Loading request details...";

        try {
            const url =
                "/api/method/employee_service_portal.api.manager_approvals.get_vpn_request_details" +
                "?request_name=" + encodeURIComponent(name);

            const response = await fetch(url, {
                credentials: "same-origin"
            });

            if (!response.ok) throw new Error("Unable to load request");

            const result = await response.json();
            const doc = result.message;

            details.replaceChildren();

            const fields = {
                "Request ID": doc.name,
                "Employee": doc.employee_name,
                "Email": doc.employee_email,
                "Contact": doc.employee_contact,
                "Department": doc.employee_department,
                "VPN Account": doc.employee_vpn_account,
                "Computer Name": doc.computer_name,
                "Serial Number": doc.employee_sn,
                "Purpose": doc.employee_vpn_purpose,
                "Start Date": doc.start_date,
                "End Date": doc.end_date,
                "Status": doc.workflow_state
            };

            Object.entries(fields).forEach(function ([label, value]) {
                const row = document.createElement("div");
                row.className = "esp-manager-detail-row";

                const strong = document.createElement("strong");
                strong.textContent = label + ": ";

                const span = document.createElement("span");
                span.textContent = value || "-";

                row.append(strong, span);
                details.appendChild(row);
            });

            actions.hidden = false;

        } catch (error) {
            details.textContent = "Unable to load VPN request details.";
            console.error(error);
        }
    });
})();



// MANAGER APPROVAL ACTION HANDLERS
(function () {
    const modal = document.getElementById("esp-manager-review-modal");
    if (!modal) return;

    const approve = document.getElementById("esp-manager-approve");
    const reject = document.getElementById("esp-manager-reject");
    const remarks = document.getElementById("esp-manager-remarks");

    let requestName = null;
    let processing = false;

    window.addEventListener("esp:manager-review", function (event) {
        requestName = event.detail.name;
        remarks.value = "";
    });

    async function processApproval(action) {
        if (!requestName || processing) return;

        if (!confirm(action + " VPN request " + requestName + "?")) {
            return;
        }

        processing = true;
        approve.disabled = true;
        reject.disabled = true;

        try {
            const response = await fetch(
                "/api/method/employee_service_portal.api.manager_approvals.process_vpn_approval",
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Frappe-CSRF-Token": frappe.csrf_token
                    },
                    body: JSON.stringify({
                        request_name: requestName,
                        action: action,
                        remarks: remarks.value
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || result.exc) {
                throw new Error(
                    result._server_messages || "Approval failed."
                );
            }

            alert("Request " + action.toLowerCase() + " completed.");

            window.location.reload();

        } catch (error) {
            console.error(error);
            alert("Unable to process request. Check server logs.");
        } finally {
            processing = false;
            approve.disabled = false;
            reject.disabled = false;
        }
    }

    approve.addEventListener("click", function () {
        processApproval("Approve");
    });

    reject.addEventListener("click", function () {
        processApproval("Reject");
    });
})();


// IT MANAGER REQUEST LIST
(function () {
    const section = document.getElementById("esp-it-approvals");
    // Legacy panel disabled: replaced by unified Action Center.
    return;
    if (!section) return;

    const toggle = section.querySelector(".esp-it-toggle");
    const panel = section.querySelector(".esp-it-panel");
    const tbody = section.querySelector("[data-it-requests]");
    const count = section.querySelector("[data-it-count]");

    async function loadRequests() {
        try {
            const response = await fetch(
                "/api/method/employee_service_portal.api.it_approvals.get_pending_it_requests",
                { credentials: "same-origin" }
            );

            if (response.status === 403) return;
            if (!response.ok) throw new Error("Unable to load IT requests");

            const result = await response.json();
            const requests = result.message?.requests || [];

            section.style.display = "";
            count.textContent = requests.length;
            tbody.replaceChildren();

            if (!requests.length) {
                const row = tbody.insertRow();
                const cell = row.insertCell();
                cell.colSpan = 5;
                cell.textContent = "No pending IT requests.";
                return;
            }

            requests.forEach(function (request) {
                const row = tbody.insertRow();

                [
                    request.name,
                    request.employee_name,
                    request.employee_department,
                    request.workflow_state
                ].forEach(function (value) {
                    row.insertCell().textContent = value || "—";
                });

                const cell = row.insertCell();
                const button = document.createElement("button");

                button.type = "button";
                button.textContent = "Review Request";

                button.addEventListener("click", function () {
                    window.dispatchEvent(
                        new CustomEvent("esp:it-review", {
                            detail: { name: request.name }
                        })
                    );
                });

                cell.appendChild(button);
            });

        } catch (error) {
            console.error("IT Manager requests:", error);
        }
    }

    toggle.addEventListener("click", function () {
        panel.hidden = !panel.hidden;
        toggle.textContent = panel.hidden
            ? "Open IT Requests"
            : "Close IT Requests";
    });

    loadRequests();
})();


// SHARED SERVICE APPROVALS
(function () {
    const section = document.getElementById("esp-shared-approvals");
    if (!section) return;

    const toggle = section.querySelector(".esp-shared-toggle");
    const panel = section.querySelector(".esp-shared-panel");
    const tbody = section.querySelector("[data-shared-requests]");
    const count = section.querySelector("[data-shared-count]");

    async function loadApprovals() {
        try {
            const response = await fetch(
                "/api/method/employee_service_portal.api.service_approvals.get_my_approval_queues",
                { credentials: "same-origin" }
            );

            if (!response.ok) {
                throw new Error("Unable to load approval queues");
            }

            const result = await response.json();
            const queues = result.message || [];
            const requests = [];

            queues.forEach(function (queue) {
                (queue.requests || []).forEach(function (request) {
                    requests.push({
                        service: queue.title,
                        doctype: queue.doctype,
                        role: queue.role,
                        name: request.name,
                        state: request.workflow_state
                    });
                });
            });

            if (!queues.length) return;

            section.style.display = "";
            count.textContent = requests.length;
            tbody.replaceChildren();

            if (!requests.length) {
                const row = tbody.insertRow();
                const cell = row.insertCell();
                cell.colSpan = 5;
                cell.textContent = "No pending approvals.";
                return;
            }

            requests.forEach(function (request) {
                const row = tbody.insertRow();

                [
                    request.service,
                    request.name,
                    request.role,
                    request.state
                ].forEach(function (value) {
                    row.insertCell().textContent = value || "—";
                });

                const cell = row.insertCell();
                const button = document.createElement("button");

                button.type = "button";
                button.textContent = "Review";
                button.disabled = false;

                button.addEventListener("click", function () {
                    window.dispatchEvent(
                        new CustomEvent("esp:shared-review", {
                            detail: request
                        })
                    );
                });

                cell.appendChild(button);
            });

        } catch (error) {
            console.error("Shared approvals:", error);
        }
    }

    toggle.addEventListener("click", function () {
        panel.hidden = !panel.hidden;
        toggle.textContent = panel.hidden
            ? "Open Case List"
            : "Close Case List";
    });

    loadApprovals();
})();



// SHARED REVIEW POPUP HANDLER
(function () {
    const modal = document.getElementById("esp-shared-review-modal");
    if (!modal) return;

    const details = modal.querySelector("[data-shared-details]");
    const actions = modal.querySelector("[data-shared-actions]");
    const error = modal.querySelector("[data-shared-error]");
    const close = modal.querySelector("[data-shared-close]");

    function closeModal() {
        modal.style.display = "none";
    }

    close.addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) closeModal();
    });

    function addField(label, value) {
        const field = document.createElement("div");
        field.className = "esp-form-field";

        const labelElement = document.createElement("label");
        labelElement.textContent = label;

        const valueElement = document.createElement("div");
        valueElement.className = "esp-form-value";
        valueElement.textContent = value || "—";

        field.appendChild(labelElement);
        field.appendChild(valueElement);
        details.appendChild(field);
    }

    window.addEventListener("esp:shared-review", async function (event) {
        const request = event.detail;
        if (!request) return;

        modal.style.display = "block";
        details.textContent = "Loading request details...";
        actions.replaceChildren();
        error.textContent = "";

        try {
            const params = new URLSearchParams({
                service_key: request.doctype === "VPN ACCESS REQUEST"
                    ? "vpn_access"
                    : "shared_folder",
                request_name: request.name,
                role: request.role
            });

            const response = await fetch(
                "/api/method/employee_service_portal.api.service_approvals.get_approval_details?" +
                params.toString(),
                { credentials: "same-origin" }
            );

            if (!response.ok) {
                throw new Error("Unable to load request details.");
            }

            const result = await response.json();
            const data = result.message;

            details.replaceChildren();

            addField("Service", data.service);
            addField("Request ID", data.name);
            addField("Employee", data.employee_name);
            addField("Department", data.employee_department);
            addField("Email", data.employee_email);
            addField("Reporting Manager", data.manager_name);
            addField("Approval Role", data.role);
            

addField("Status", data.workflow_state);

// FULL EMPLOYEE REQUEST DETAILS
if (Array.isArray(data.details) && data.details.length) {

    const heading = document.createElement("h3");
    heading.textContent = "Submitted Request Details";
    heading.style.cssText =
        "margin:24px 0 12px;font-size:18px;font-weight:600;";

    details.appendChild(heading);

    data.details.forEach(function (field) {
        addField(field.label, field.value);
    });
}

// REQUEST REQUIREMENTS / AUTHORIZED USERS
if (data.child_table) {

    const tableData = data.child_table;

    const heading = document.createElement("h3");
    heading.textContent = tableData.title;
    heading.style.cssText =
        "margin:24px 0 12px;font-size:18px;font-weight:600;";

    details.appendChild(heading);

    const wrapper = document.createElement("div");
    wrapper.style.cssText =
        "width:100%;overflow-x:auto;margin-bottom:20px;";

    const table = document.createElement("table");
    table.style.cssText =
        "width:100%;border-collapse:collapse;font-size:13px;";

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    tableData.columns.forEach(function (column) {
        const th = document.createElement("th");
        th.textContent = column.label;
        th.style.cssText =
            "padding:10px;border:1px solid #ddd;background:#f5f5f5;text-align:left;";
        headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    if (!tableData.rows.length) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");

        td.colSpan = tableData.columns.length;
        td.textContent = "No requirements specified.";
        td.style.padding = "12px";

        tr.appendChild(td);
        tbody.appendChild(tr);
    }

    tableData.rows.forEach(function (record) {
        const tr = document.createElement("tr");

        tableData.columns.forEach(function (column) {
            const td = document.createElement("td");

            td.textContent =
                record[column.fieldname] || "—";

            td.style.cssText =
                "padding:10px;border:1px solid #ddd;";

            tr.appendChild(td);
        });

        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrapper.appendChild(table);
    details.appendChild(wrapper);
}



// SHARED FOLDER WORKFLOW ACTIONS
if (data.doctype === "SHARED FOLDER REQUEST") {

    const roleActions = {
        "MANAGER": {
            "Submitted": ["Approve", "Reject"]
        },
        "IT MANAGER": {
            "IT Processing": [
                "Approve",
                "Reject",
                "Request Resubmission"
            ]
        },
        "Tech INFRA": {
            "IT Manager Approve": ["Claim"],
            "Implementer INFRA": ["Complete"]
        }
    };

    const allowed =
        roleActions[data.role]?.[data.workflow_state] || [];

    if (allowed.length) {
        const container = document.createElement("div");
        container.style.width = "100%";

        const heading = document.createElement("h3");
        heading.textContent = data.role + " Actions";
        container.appendChild(heading);

        const isInfraCompletion =
            data.role === "Tech INFRA" &&
            data.workflow_state === "Implementer INFRA";

        if (isInfraCompletion) {
            const label = document.createElement("div");
            label.textContent = "INFRA REMARKS *";
            label.style.cssText =
                "font-weight:600;margin-top:12px;";

            const reminder = document.createElement("div");
            reminder.textContent =
                "Please enter the shared folder access credentials here.";
            reminder.style.cssText =
                "font-style:italic;font-size:12px;" +
                "color:#6b7280;margin-top:5px;";

            container.appendChild(label);
            container.appendChild(reminder);
        }

        const remarks = document.createElement("textarea");
        remarks.rows = 3;
        remarks.placeholder = isInfraCompletion
            ? "Enter INFRA remarks (required)"
            : "Enter remarks (optional)";
        remarks.style.cssText =
            "width:100%;padding:12px;margin:12px 0;";

        container.appendChild(remarks);

        const buttons = document.createElement("div");
        buttons.style.cssText =
            "display:flex;gap:10px;flex-wrap:wrap;";

        allowed.forEach(function (action) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = action;

            if (action === "Reject") {
                button.style.background = "#b91c1c";
            }

            button.addEventListener("click", async function () {
                if (!confirm(
                    "Confirm " + action + " for " + data.name + "?"
                )) return;

                buttons.querySelectorAll("button").forEach(
                    b => b.disabled = true
                );

                error.textContent = "Processing request...";

                try {
                    const response = await fetch(
                        "/api/method/employee_service_portal.api.service_approvals.process_shared_folder_action",
                        {
                            method: "POST",
                            credentials: "same-origin",
                            headers: {
                                "Content-Type": "application/json",
                                "X-Frappe-CSRF-Token":
                                    frappe.csrf_token || ""
                            },
                            body: JSON.stringify({
                                request_name: data.name,
                                role: data.role,
                                action: action,
                                remarks: remarks.value
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok || result.exc ||
                        !result.message?.workflow_state) {
                        throw new Error(
                            result.exception ||
                            "Workflow action failed."
                        );
                    }

                    alert(
                        "Request successfully updated to: " +
                        result.message.workflow_state
                    );

                    window.location.reload();

                } catch (err) {
                    console.error("Shared Folder action:", err);
                    error.textContent = err.message;

                    buttons.querySelectorAll("button").forEach(
                        b => b.disabled = false
                    );
                }
            });

            buttons.appendChild(button);
        });

        container.appendChild(buttons);
        actions.appendChild(container);
    }
}


// VPN MANAGER WORKFLOW ACTIONS
if (
    data.doctype === "VPN ACCESS REQUEST" &&
    data.role === "MANAGER" &&
    data.workflow_state === "Submitted"
) {
    const container = document.createElement("div");
    container.style.width = "100%";

    const heading = document.createElement("h3");
    heading.textContent = "Manager Decision";
    container.appendChild(heading);

    const remarks = document.createElement("textarea");
    remarks.rows = 3;
    remarks.placeholder = "Manager remarks";
    remarks.style.width = "100%";
    remarks.style.marginBottom = "12px";
    container.appendChild(remarks);

    const buttons = document.createElement("div");
    buttons.style.cssText =
        "display:flex;gap:10px;flex-wrap:wrap;";

    ["Approve", "Reject"].forEach(function (action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = action;
        button.dataset.action = action;

        if (action === "Reject") {
            button.style.background = "#b91c1c";
            button.style.borderColor = "#b91c1c";
        }

        button.addEventListener("click", async function () {
            if (!confirm(action + " request " + data.name + "?")) {
                return;
            }

            buttons.querySelectorAll("button").forEach(
                b => b.disabled = true
            );

            error.textContent = "Processing...";

            try {
                const response = await fetch(
                    "/api/method/employee_service_portal.api.manager_approvals.process_vpn_approval",
                    {
                        method: "POST",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json",
                            "X-Frappe-CSRF-Token":
                                frappe.csrf_token || ""
                        },
                        body: JSON.stringify({
                            request_name: data.name,
                            action: action,
                            remarks: remarks.value
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok || result.exc ||
                    !result.message?.workflow_state) {
                    throw new Error(
                        result.exception || "Approval failed."
                    );
                }

                alert(
                    "Request updated to: " +
                    result.message.workflow_state
                );

                window.location.reload();

            } catch (err) {
                error.textContent = err.message;

                buttons.querySelectorAll("button").forEach(
                    b => b.disabled = false
                );
            }
        });

        buttons.appendChild(button);
    });

    container.appendChild(buttons);
    actions.appendChild(container);
}

// VPN IT MANAGER WORKFLOW ACTIONS
if (
    data.doctype === "VPN ACCESS REQUEST" &&
    data.role === "IT MANAGER"
) {
    const available = {
        "Manager Approved": ["Start Implementation"],
        "IT Processing": [
            "Complete",
            "Request Resubmission",
            "Reject"
        ]
    };

    const allowed = available[data.workflow_state] || [];

    if (allowed.length) {
        const remarks = document.createElement("textarea");
        remarks.placeholder = "IT Manager remarks";
        remarks.rows = 3;
        remarks.style.cssText =
            "width:100%;padding:10px;margin-bottom:12px;";

        const container = document.createElement("div");
        container.style.width = "100%";
        container.appendChild(remarks);

        const buttons = document.createElement("div");
        buttons.style.cssText =
            "display:flex;gap:10px;flex-wrap:wrap;";

        allowed.forEach(function (action) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = action;
            button.style.cssText =
                "padding:9px 15px;border-radius:6px;";

            button.addEventListener("click", async function () {
                if (!confirm("Confirm action: " + action + "?")) {
                    return;
                }

                buttons.querySelectorAll("button").forEach(
                    b => b.disabled = true
                );

                error.textContent = "Processing...";

                try {
                    const response = await fetch(
                        "/api/method/employee_service_portal.api.it_approvals.process_vpn_it_action",
                        {
                            method: "POST",
                            credentials: "same-origin",
                            headers: {
                                "Content-Type": "application/json",
                                "X-Frappe-CSRF-Token":
                                    frappe.csrf_token || ""
                            },
                            body: JSON.stringify({
                                request_name: data.name,
                                action: action,
                                remarks: remarks.value
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok || result.exc) {
                        throw new Error(
                            result.message?.message ||
                            "Workflow action failed."
                        );
                    }

                    alert(
                        "Request updated to: " +
                        result.message.workflow_state
                    );

                    window.location.reload();

                } catch (e) {
                    error.textContent = e.message;
                    buttons.querySelectorAll("button").forEach(
                        b => b.disabled = false
                    );
                }
            });

            buttons.appendChild(button);
        });

        container.appendChild(buttons);
        actions.appendChild(container);
    }
}


        } catch (err) {
            details.textContent = "";
            error.textContent = err.message;
        }
    });
})();


// IT MANAGER REVIEW POPUP BRIDGE
(function () {
    window.addEventListener("esp:it-review", function (event) {
        const request = event.detail;

        if (!request || !request.name) return;

        window.dispatchEvent(
            new CustomEvent("esp:shared-review", {
                detail: {
                    service: "VPN Access Request",
                    doctype: "VPN ACCESS REQUEST",
                    name: request.name,
                    role: "IT MANAGER",
                    state: ""
                }
            })
        );
    });
})();



// MANAGER CLOSE BUTTON ANIMATION
(function () {
    const button = document.querySelector(
        "#esp-manager-approvals .esp-manager-toggle"
    );

    if (!button) return;

    function updateButton() {
        const isClose =
            button.textContent.trim() === "Close Approvals";

        button.classList.toggle("is-close", isClose);
    }

    const observer = new MutationObserver(updateButton);

    observer.observe(button, {
        childList: true,
        characterData: true,
        subtree: true
    });

    updateButton();
})();


// IT MANAGER CLOSE BUTTON ANIMATION
(function () {
    const button = document.querySelector(
        "#esp-it-approvals .esp-it-toggle"
    );

    if (!button) return;

    function updateButton() {
        button.classList.toggle(
            "is-close",
            button.textContent.trim() === "Close IT Requests"
        );
    }

    const observer = new MutationObserver(updateButton);

    observer.observe(button, {
        childList: true,
        characterData: true,
        subtree: true
    });

    updateButton();
})();


// IT APPROVAL STATUS BADGE DESIGN
(function () {

    const statusClasses = {
        "Manager Approved": "manager-approved",
        "IT Processing": "it-processing",
        "Completed": "completed",
        "Rejected": "rejected",
        "Manager Rejected": "manager-rejected",
        "Resubmission Required": "resubmission-required"
    };

    function createBadge(status) {
        const badge = document.createElement("span");
        badge.className =
            "esp-workflow-badge esp-status-" +
            (statusClasses[status] || "default");

        badge.textContent = status;
        return badge;
    }

    function updateITTable() {
        const tbody = document.querySelector(
            "#esp-it-approvals [data-it-requests]"
        );

        if (!tbody) return;

        tbody.querySelectorAll("tr").forEach(function (row) {
            const cells = row.querySelectorAll("td");

            if (cells.length !== 5) return;

            const cell = cells[3];

            if (cell.querySelector(".esp-workflow-badge")) return;

            const status = cell.textContent.trim();

            cell.replaceChildren(createBadge(status));
        });
    }

    function updatePopupStatus() {
        const container = document.querySelector(
            "#esp-shared-review-modal [data-shared-details]"
        );

        if (!container) return;

        container.querySelectorAll(".esp-form-field").forEach(
            function (field) {
                const label = field.querySelector("label");
                const value = field.querySelector(".esp-form-value");

                if (!label || !value) return;
                if (label.textContent.trim() !== "Status") return;
                if (value.querySelector(".esp-workflow-badge")) return;

                const status = value.textContent.trim();

                value.replaceChildren(createBadge(status));
            }
        );
    }

    const tableBody = document.querySelector(
        "#esp-it-approvals [data-it-requests]"
    );

    if (tableBody) {
        new MutationObserver(updateITTable).observe(tableBody, {
            childList: true,
            subtree: true
        });

        updateITTable();
    }

    const modalDetails = document.querySelector(
        "#esp-shared-review-modal [data-shared-details]"
    );

    if (modalDetails) {
        new MutationObserver(updatePopupStatus).observe(
            modalDetails,
            {
                childList: true,
                subtree: true
            }
        );

        updatePopupStatus();
    }

})();


// MANAGER APPROVAL STATUS BADGES
(function () {

    const statusClasses = {
        "Submitted": "submitted",
        "Manager Approved": "manager-approved",
        "Manager Rejected": "manager-rejected"
    };

    function updateManagerTable() {

        const tbody = document.querySelector(
            "#esp-manager-approvals [data-manager-requests]"
        );

        if (!tbody) return;

        tbody.querySelectorAll("tr").forEach(function (row) {

            const cells = row.querySelectorAll("td");

            if (cells.length < 4) return;

            const statusCell = Array.from(cells).find(function (cell) {
                return Object.keys(statusClasses).includes(
                    cell.textContent.trim()
                );
            });

            if (!statusCell) return;

            if (statusCell.querySelector(".esp-workflow-badge")) {
                return;
            }

            const status = statusCell.textContent.trim();

            const badge = document.createElement("span");

            badge.className =
                "esp-workflow-badge esp-status-" +
                (statusClasses[status] || "default");

            badge.textContent = status;

            statusCell.replaceChildren(badge);
        });
    }

    const root = document.querySelector(
        "#esp-manager-approvals"
    );

    if (!root) return;

    const observer = new MutationObserver(updateManagerTable);

    observer.observe(root, {
        childList: true,
        subtree: true
    });

    updateManagerTable();

})();


// SHARED APPROVAL STATUS BADGES AND CLOSE ANIMATION
(function () {

    const root = document.getElementById("esp-shared-approvals");
    if (!root) return;

    const button = root.querySelector(".esp-shared-toggle");
    const tbody = root.querySelector("[data-shared-requests]");

    const statusClasses = {
        "Submitted": "submitted",
        "Manager Approved": "manager-approved",
        "Manager Rejected": "manager-rejected",
        "IT Processing": "it-processing",
        "IT Manager Approve": "it-manager-approve",
        "Implementer INFRA": "implementer-infra",
        "Completed": "completed",
        "Rejected": "rejected",
        "Resubmission Required": "resubmission-required"
    };

    function updateButton() {
        if (!button) return;

        button.classList.toggle(
            "is-close",
            button.textContent.trim() === "Close Case List"
        );
    }

    if (button) {
        new MutationObserver(updateButton).observe(button, {
            childList: true,
            characterData: true,
            subtree: true
        });

        updateButton();
    }

    function updateStatuses() {
        if (!tbody) return;

        tbody.querySelectorAll("tr").forEach(function (row) {

            const cells = row.querySelectorAll("td");

            // Service, Request ID, Role, Status, Action
            if (cells.length !== 5) return;

            const cell = cells[3];

            if (cell.querySelector(".esp-workflow-badge")) return;

            const status = cell.textContent.trim();

            const badge = document.createElement("span");

            badge.className =
                "esp-workflow-badge esp-status-" +
                (statusClasses[status] || "default");

            badge.textContent = status;

            cell.replaceChildren(badge);
        });
    }

    if (tbody) {
        new MutationObserver(updateStatuses).observe(tbody, {
            childList: true
        });

        updateStatuses();
    }

})();


// APPROVAL TITLE NOTIFICATION COUNTERS
(function () {

    const sections = [
        "esp-manager-approvals",
        "esp-it-approvals",
        "esp-shared-approvals"
    ];

    sections.forEach(function (sectionId) {

        const section = document.getElementById(sectionId);
        if (!section) return;

        const title = section.querySelector(
            ".esp-manager-header h2"
        );

        const counter = section.querySelector(
            ".esp-manager-summary strong"
        );

        if (!title || !counter) return;

        const badge = document.createElement("span");
        badge.className = "esp-approval-notification";

        title.appendChild(badge);

        function updateBadge() {
            const count = parseInt(
                counter.textContent.trim(), 10
            );

            const value = Number.isFinite(count) ? count : 0;

            badge.textContent = value > 99 ? "99+" : String(value);
            badge.classList.toggle("is-zero", value === 0);
        }

        new MutationObserver(updateBadge).observe(counter, {
            childList: true,
            characterData: true,
            subtree: true
        });

        updateBadge();
    });

})();


// CORPORATE ROLE-AWARE SIDEBAR
(function () {
    const portal = document.querySelector(".esp-portal");
    const header = portal?.querySelector(".esp-corporate-header");

    if (!portal || !header ||
        document.querySelector(".esp-corporate-sidebar")) return;

    const sidebar = document.createElement("nav");
    sidebar.className = "esp-corporate-sidebar";
    sidebar.setAttribute("aria-label", "Portal navigation");

    const title = document.createElement("div");
    title.className = "esp-sidebar-title";
    title.textContent = "WORKSPACE";
    sidebar.appendChild(title);

    const main = document.createElement("div");
    main.className = "esp-sidebar-main";

    // Preserve existing elements and their event listeners.
    while (header.nextSibling) {
        main.appendChild(header.nextSibling);
    }

    portal.appendChild(sidebar);
    portal.appendChild(main);
    portal.classList.add("esp-sidebar-layout");

    const items = [
        ["Dashboard", ".esp-welcome", "⌂"],
        ["My Requests", "#esp-my-requests", "▤"],
        ["Employee Services", ".esp-services", "▦"],
        ["Approval Center", "#esp-shared-approvals", "✓"],
        ["Meeting Room", "#esp-meeting-scheduler", "▣"]
    ];

    items.forEach(function ([label, selector, symbol]) {
        const target = main.querySelector(selector);
        if (!target) return;

        const link = document.createElement("a");
        link.href = "#";
        link.className = "esp-sidebar-link";

        const icon = document.createElement("span");
        icon.textContent = symbol;
        icon.setAttribute("aria-hidden", "true");

        const text = document.createElement("span");
        text.textContent = label;

        link.append(icon, text);
        sidebar.appendChild(link);

        function updateVisibility() {
            const visible =
                getComputedStyle(target).display !== "none" &&
                !target.hidden;

            link.hidden = !visible;
            link.style.display = visible ? "" : "none";
        }

        updateVisibility();

        new MutationObserver(updateVisibility).observe(target, {
            attributes: true,
            attributeFilter: ["style", "hidden", "class"]
        });

        link.addEventListener("click", function (event) {
            event.preventDefault();

            sidebar.querySelectorAll(".esp-sidebar-link")
                .forEach(a => a.classList.remove("active"));

            link.classList.add("active");

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    });
})();


// CORPORATE APPROVAL CENTER ROLE TABS
(function () {
    const root = document.getElementById("esp-shared-approvals");
    if (!root) return;

    const panel = root.querySelector(".esp-shared-panel");
    const tbody = root.querySelector("[data-shared-requests]");
    if (!panel || !tbody || root.querySelector(".esp-role-tabs")) return;

    const tabs = document.createElement("div");
    tabs.className = "esp-role-tabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Filter approvals by role");

    panel.insertBefore(tabs, panel.firstChild);

    let selected = "All";
    let availableRoles = [];
    const roles = ["MANAGER", "IT MANAGER", "Tech INFRA"];

    function getRows() {
        return Array.from(tbody.querySelectorAll("tr"))
            .filter(row => row.cells.length === 5);
    }

    function renderTabs() {
        const rows = getRows();
        tabs.replaceChildren();

        const options = ["All", ...availableRoles];

        options.forEach(function (role) {
            const count = role === "All"
                ? rows.length
                : rows.filter(row =>
                    row.cells[2].textContent.trim() === role
                ).length;

            const button = document.createElement("button");
            button.type = "button";
            button.className = "esp-role-tab";
            button.classList.toggle("active", selected === role);
            button.setAttribute("aria-pressed", String(selected === role));

            button.appendChild(document.createTextNode(
                role === "All" ? "All Requests" : role
            ));

            const number = document.createElement("span");
            number.textContent = String(count);
            button.appendChild(number);

            button.addEventListener("click", function () {
                selected = role;
                update();
            });

            tabs.appendChild(button);
        });
    }

    function update() {
        getRows().forEach(function (row) {
            const role = row.cells[2].textContent.trim();

            row.hidden = selected !== "All" && role !== selected;
            row.style.display = row.hidden ? "none" : "";
        });

        renderTabs();
    }

    // Use server-returned queues to identify authorized roles,
    // including roles with zero pending requests.
    fetch(
        "/api/method/employee_service_portal.api.service_approvals.get_my_approval_queues",
        { credentials: "same-origin" }
    )
    .then(response => {
        if (!response.ok) throw new Error("Unable to load roles");
        return response.json();
    })
    .then(result => {
        const queues = result.message || [];

        availableRoles = roles.filter(role =>
            queues.some(queue => queue.role === role)
        );

        update();
    })
    .catch(error => console.error("Approval tabs:", error));

    // Refresh counters and filters when requests load.
    new MutationObserver(update).observe(tbody, {
        childList: true
    });

    update();
})();


// DYNAMIC APPROVAL CENTER HEADINGS
(function () {
    const root = document.getElementById("esp-shared-approvals");
    if (!root) return;

    const heading = root.querySelector(".esp-manager-header h2");
    const description = root.querySelector(".esp-manager-header p");
    const tabs = root.querySelector(".esp-role-tabs");

    if (!heading || !description || !tabs) return;

    const headings = {
        "All Requests": [
            "ACTION CENTER",
            "Review and process requests assigned to your roles"
        ],
        "MANAGER": [
            "MANAGER SECTION",
            "Review and approve employee requests"
        ],
        "IT MANAGER": [
            "IT MANAGER SECTION",
            "Review and process requests requiring IT approval"
        ],
        "Tech INFRA": [
            "TECH INFRA SECTION",
            "Review and claim the case"
        ]
    };

    function updateHeading() {
        const active = tabs.querySelector(".esp-role-tab.active");
        if (!active) return;

        // Tab labels include their pending count.
        const label = active.childNodes[0]?.textContent.trim();
        const selected = headings[label] || headings["All Requests"];

        // Preserve the existing notification badge.
        const badge = heading.querySelector(".esp-approval-notification");

        heading.firstChild.textContent = selected[0] + " ";

        if (badge && badge.parentElement !== heading) {
            heading.appendChild(badge);
        }

        description.textContent = selected[1];
    }

    tabs.addEventListener("click", function () {
        requestAnimationFrame(updateHeading);
    });

    new MutationObserver(updateHeading).observe(tabs, {
        childList: true
    });

    updateHeading();
})();


// CORPORATE HEADER LIVE CLOCK
(function () {
    const clock = document.getElementById("esp-live-clock");
    if (!clock) return;

    // Server time is the initial reference.
    const serverTime = Date.now();
    const startedAt = Date.now();
    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kuala_Lumpur",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    });

    function updateClock() {
        const now = new Date(serverTime + (Date.now() - startedAt));
        clock.textContent = formatter.format(now) + " MYT";
    }

    updateClock();
    setInterval(updateClock, 1000);
})();


/* Corporate Meeting Room Booking Details v1 */
(function () {
    if (window.__espBookingDetailsInitialized) return;
    window.__espBookingDetailsInitialized = true;

    const modal = document.getElementById(
        "esp-booking-details-modal"
    );

    if (!modal) return;

    const grid = modal.querySelector(
        ".esp-booking-details-grid"
    );

    const errorBox = modal.querySelector(
        ".esp-booking-details-error"
    );

    function closeModal() {
        modal.hidden = true;
    }

    modal.querySelector(".esp-booking-modal-close")
        .addEventListener("click", closeModal);

    modal.querySelector(".esp-booking-modal-done")
        .addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !modal.hidden) {
            closeModal();
        }
    });

    function formatDateTime(value) {
        if (!value) return "-";

        const parsed = new Date(
            String(value).replace(" ", "T")
        );

        if (Number.isNaN(parsed.getTime())) {
            return String(value);
        }

        return parsed.toLocaleString("en-MY", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    }

    function addField(label, value, wide) {
        const field = document.createElement("div");
        field.className =
            "esp-booking-detail-field" +
            (wide ? " wide" : "");

        const caption = document.createElement("label");
        caption.textContent = label;

        const content = document.createElement("div");
        content.className = "esp-booking-detail-value";
        content.textContent =
            value === null ||
            value === undefined ||
            value === ""
                ? "-"
                : String(value);

        field.append(caption, content);
        grid.appendChild(field);
    }

    async function openBookingDetails(bookingName) {
        modal.hidden = false;
        grid.replaceChildren();
        errorBox.hidden = true;

        addField("Booking Details", "Loading...");

        try {
            const url =
                "/api/method/employee_service_portal.api.meeting_room.get_booking_details" +
                "?booking_name=" +
                encodeURIComponent(bookingName);

            const response = await fetch(url, {
                method: "GET",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || result.exc || !result.message) {
                throw new Error("Unable to retrieve booking details.");
            }

            const doc = result.message;

            grid.replaceChildren();

            addField("Meeting Title", doc.meeting_title, true);
            addField("Start Date & Time", formatDateTime(doc.start_datetime));
            addField("End Date & Time", formatDateTime(doc.end_datetime));
            addField("Meeting Room", doc.meeting_room);
            addField("Booking Status", doc.status);
            addField("Requester Name", doc.employee_name);
            addField("Requester Email", doc.employee_email);
            addField("Number of Attendees", doc.number_of_attendees);
            addField("Booking Reference", doc.name);
            addField("Purpose", doc.purpose, true);

        } catch (error) {
            grid.replaceChildren();
            errorBox.textContent = error.message;
            errorBox.hidden = false;
        }
    }

    /*
       Capture clicks on own bookings before the
       existing redirect handler executes.
       Other employees' bookings retain their
       existing availability warning.
    */
    document.addEventListener("click", function (event) {
        const booking = event.target.closest(
            "#esp-meeting-scheduler .esp-booking"
        );

        if (!booking) return;

        if (booking.dataset.mine !== "1") return;

        event.preventDefault();
        event.stopPropagation();

        const bookingName = booking.dataset.name;

        if (bookingName) {
            openBookingDetails(bookingName);
        }
    }, true);

})();


/* Employee Portal My Request Details v2 */
(function () {
    const modal = document.getElementById(
        "esp-my-request-details-modal"
    );

    if (!modal) return;

    const body = modal.querySelector(".esp-my-details-body");
    let requestSequence = 0;

    function closeModal() {
        requestSequence++;
        modal.hidden = true;
    }

    modal.querySelector(".esp-my-details-close")
        .addEventListener("click", closeModal);

    modal.querySelector(".esp-my-details-done")
        .addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !modal.hidden) {
            closeModal();
        }
    });

    function addField(grid, label, value, editableName = null) {
    const field = document.createElement("div");
    field.className = "esp-my-details-field";

    const heading = document.createElement("div");
    heading.className = "esp-my-details-label";
    heading.textContent = label;

    let content;

    if (editableName) {
        content = document.createElement("input");
        content.type = "text";
        content.name = editableName;
        content.value = value == null ? "" : String(value);
        content.className = "form-control";
        content.style.width = "100%";
        content.style.padding = "10px";
        content.style.marginTop = "6px";
        content.setAttribute("aria-label", label);
    } else {
        content = document.createElement("div");
        content.className = "esp-my-details-value";
        content.textContent =
            value === null || value === undefined || value === ""
                ? "-"
                : String(value);
    }

    field.append(heading, content);
    grid.appendChild(field);
}

    window.espOpenMyRequestDetails = async function (doctype, name) {
        const sequence = ++requestSequence;

        modal.hidden = false;
        body.textContent = "Loading request details...";

        try {
            const params = new URLSearchParams({
                doctype: doctype,
                request_name: name
            });

            const response = await fetch(
                "/api/method/" +
                "employee_service_portal.api.my_requests." +
                "get_my_request_details?" + params.toString(),
                {
                    method: "GET",
                    credentials: "same-origin",
                    headers: {"Accept": "application/json"}
                }
            );

            const result = await response.json();

            if (!response.ok || result.exc || !result.message) {
                throw new Error("Unable to load request details.");
            }

            if (sequence !== requestSequence || modal.hidden) return;

            const doc = result.message;
            body.replaceChildren();

            const grid = document.createElement("div");
            grid.className = "esp-my-details-grid";

            addField(grid, "Request ID", doc.name);
            addField(grid, "Status", doc.status);

            const canEditVpn = (
            doctype === "VPN ACCESS REQUEST" &&
            doc.can_resubmit === true
            );

            Object.entries(doc.details || {}).forEach(
            function ([label, value]) {
            let editableName = null;

            if (canEditVpn) {
            if (label === "Computer Name") {
                editableName = "computer_name";
            } else if (label === "Serial Number") {
                editableName = "employee_sn";
            }
        }

        addField(grid, label, value, editableName);
    }
);

body.appendChild(grid);

    /* ESP VPN INLINE SAVE BUTTON V1 */
    if (canEditVpn) {
    const actions = document.createElement("div");
    actions.className = "esp-vpn-resubmission-actions";
    actions.style.marginTop = "16px";
    actions.style.display = "flex";
    actions.style.justifyContent = "flex-end";

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "btn btn-primary";
    saveButton.textContent = "Save Changes";

saveButton.addEventListener("click", async function () {
    if (saveButton.disabled) return;

    const computerInput = grid.querySelector(
        'input[name="computer_name"]'
    );

    const serialInput = grid.querySelector(
        'input[name="employee_sn"]'
    );

    if (!computerInput || !serialInput) {
        frappe.msgprint("VPN editable fields not found.");
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const response = await fetch(
            "/api/method/employee_service_portal.api.my_requests.save_vpn_resubmission",
            {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "X-Frappe-CSRF-Token":
                        window.frappe?.csrf_token ||
                        window.csrf_token ||
                        ""
                },
                body: JSON.stringify({
                    request_name: name,
                    computer_name: computerInput.value,
                    employee_sn: serialInput.value,
                    vpn_requirements: Array.from(
                        body.querySelectorAll("tr[data-requirement-name]")
                    ).map(function (row) {
                        const requirement = {
                            name: row.dataset.requirementName
                        };

                        [
                            "ipurl",
                            "port",
                            "server_pathdb_name",
                            "db_user_id"
                        ].forEach(function (fieldname) {
                            const input = row.querySelector(
                                'input[data-requirement-field="' +
                                fieldname + '"]'
                            );

                            requirement[fieldname] = input
                                ? input.value
                                : "";
                        });

                        return requirement;
                    })
                })
            }
        );

        const result = await response.json();

        if (
            !response.ok ||
            result.exc ||
            !result.message?.success
        ) {
            throw new Error(
                result.message?.message ||
                "Unable to save VPN request."
            );
        }

        if (sequence !== requestSequence || modal.hidden) {
            return;
        }
        
        // Update the saved baseline after the API confirms success.
        // Resubmit will now compare against the latest saved values.
        doc.details["Computer Name"] = result.message.computer_name;
        doc.details["Serial Number"] = result.message.employee_sn;

        if (Array.isArray(result.message.vpn_requirements)) {
            doc.vpn_requirements = result.message.vpn_requirements;
        }

        frappe.show_alert({
            message: "VPN request changes saved successfully.",
            indicator: "green"
        });

    } catch (error) {
        if (sequence !== requestSequence || modal.hidden) {
            return;
        }

        frappe.msgprint(
            error.message || "Unable to save VPN request."
        );

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Changes";
    }
});

        /* ESP VPN RESUBMIT BUTTON V1 */

    const resubmitButton = document.createElement("button");
    resubmitButton.type = "button";
    resubmitButton.className = "btn btn-success";
    resubmitButton.textContent = "Resubmit";
    resubmitButton.style.marginLeft = "10px";

    resubmitButton.addEventListener("click", async function () {
        if (resubmitButton.disabled || saveButton.disabled) return;

        const computerInput = grid.querySelector(
            'input[name="computer_name"]'
        );
        const serialInput = grid.querySelector(
            'input[name="employee_sn"]'
        );

        if (!computerInput || !serialInput) {
            frappe.msgprint("VPN editable fields not found.");
            return;
        }

        const originalComputer = String(
            doc.details?.["Computer Name"] || ""
        );

        const originalSerial = String(
            doc.details?.["Serial Number"] || ""
        );

        if (
    computerInput.value !== originalComputer ||
    serialInput.value !== originalSerial ||
    Array.from(
        body.querySelectorAll("tr[data-requirement-name]")
    ).some(function (row) {
        const original = (doc.vpn_requirements || []).find(
            function (item) {
                return item.name === row.dataset.requirementName;
            }
        );

        if (!original) return true;

        return [
            "ipurl",
            "port",
            "server_pathdb_name",
            "db_user_id"
        ].some(function (fieldname) {
            const input = row.querySelector(
                'input[data-requirement-field="' +
                fieldname + '"]'
            );

            return !input ||
                input.value !== String(original[fieldname] ?? "");
        });
    })
) {
    frappe.show_alert({
        message: "Please click Save Changes before resubmitting your VPN request.",
        indicator: "orange"
    }, 7);

    return;
}
        
        /* ESP VPN RESUBMIT CONFIRMATION LAYER FIX V1 */
    const confirmationLayerObserver = new MutationObserver(function () {
    const confirmation = [...document.querySelectorAll(".modal.show")]
        .at(-1);

    const backdrop = [...document.querySelectorAll(".modal-backdrop.show")]
        .at(-1);

    if (confirmation) {
        confirmation.style.setProperty(
            "z-index", "100002", "important"
        );
    }

    if (backdrop) {
        backdrop.style.setProperty(
            "z-index", "100001", "important"
        );
    }

    if (confirmation) {
        confirmationLayerObserver.disconnect();
    }
});

confirmationLayerObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"]
});
        
        frappe.confirm(
            "Resubmit this VPN request to IT Processing?",
            async function () {
                resubmitButton.disabled = true;
                saveButton.disabled = true;
                resubmitButton.textContent = "Resubmitting...";

                try {
                    const response = await fetch(
                        "/api/method/employee_service_portal.api.vpn_resubmission.resubmit_vpn_request",
                        {
                            method: "POST",
                            credentials: "same-origin",
                            headers: {
                                "Content-Type": "application/json",
                                "Accept": "application/json",
                                "X-Frappe-CSRF-Token":
                                    window.frappe?.csrf_token ||
                                    window.csrf_token ||
                                    ""
                            },
                            body: JSON.stringify({
                                request_name: name
                            })
                        }
                    );

                    const result = await response.json();

                    if (
                        !response.ok ||
                        result.exc ||
                        result.message?.workflow_state !== "IT Processing"
                    ) {
                        throw new Error(
                            result.message?.message ||
                            "Unable to resubmit VPN request."
                        );
                    }

                    frappe.show_alert({
                        message: "VPN request resubmitted successfully.",
                        indicator: "green"
                    });

                    window.location.reload();

                } catch (error) {
                    frappe.msgprint(
                        error.message || "Unable to resubmit VPN request."
                    );

                    resubmitButton.disabled = false;
                    saveButton.disabled = false;
                    resubmitButton.textContent = "Resubmit";
                }
            }
        );
    });

    actions.appendChild(saveButton);
    actions.appendChild(resubmitButton);
    body.appendChild(actions);
}
            
            /* VPN Requirements Popup v1 */
            if (Array.isArray(doc.vpn_requirements) &&
                doc.vpn_requirements.length) {

                const heading = document.createElement("div");
                heading.className = "esp-my-details-section";
                heading.textContent = "VPN ACCESS REQUIREMENTS";
                body.appendChild(heading);

                const wrapper = document.createElement("div");
                wrapper.style.overflowX = "auto";

                const table = document.createElement("table");
                table.className = "esp-my-detail-table";

                const columns = [
                    ["IP / URL", "ipurl"],
                    ["Port", "port"],
                    ["Server Path / DB Name", "server_pathdb_name"],
                    ["DB User ID", "db_user_id"]
                ];

                const thead = document.createElement("thead");
                const headerRow = document.createElement("tr");

                columns.forEach(function ([label]) {
                    const th = document.createElement("th");
                    th.textContent = label;
                    headerRow.appendChild(th);
                });

                thead.appendChild(headerRow);
                table.appendChild(thead);

                const tbody = document.createElement("tbody");

                /* ESP VPN REQUIREMENTS INLINE EDIT V1 */

doc.vpn_requirements.forEach(function (requirement) {
    const row = document.createElement("tr");

    row.dataset.requirementName = requirement.name || "";

    columns.forEach(function ([label, key]) {
        const td = document.createElement("td");

        const value = requirement[key] == null
            ? ""
            : String(requirement[key]);

        if (canEditVpn) {
            const input = document.createElement("input");

            input.type = "text";
            input.className = "form-control";
            input.name = key;
            input.value = value;
            input.dataset.requirementField = key;

            input.style.minWidth = "130px";
            input.style.width = "100%";

            td.appendChild(input);
        } else {
            td.textContent = value || "-";
        }

        row.appendChild(td);
    });

    tbody.appendChild(row);
});

                table.appendChild(tbody);
                wrapper.appendChild(table);
                body.appendChild(wrapper);
            }


            
/* ESP SFR RESUBMISSION INLINE EDIT V1 */
if (Array.isArray(doc.authorized_users)) {

    const canEditSfr = (
        doctype === "SHARED FOLDER REQUEST" &&
        doc.can_resubmit === true
    );

    const heading = document.createElement("div");
    heading.className = "esp-my-details-section";
    heading.textContent = "AUTHORIZED FOLDER USERS";
    body.appendChild(heading);

    const wrapper = document.createElement("div");
    wrapper.style.overflowX = "auto";

    const table = document.createElement("table");
    table.className = "esp-my-detail-table";

    const columns = [
        ["Folder Name", "folder_name"],
        ["Company Email", "company_email"],
        ["Permission", "permission"]
    ];

    const thead = document.createElement("thead");
    const header = document.createElement("tr");

    columns.forEach(function ([label]) {
        const th = document.createElement("th");
        th.textContent = label;
        header.appendChild(th);
    });

    thead.appendChild(header);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    doc.authorized_users.forEach(function (user) {
        const row = document.createElement("tr");
        row.dataset.sfrRowName = user.name || "";

        columns.forEach(function ([label, fieldname]) {
            const td = document.createElement("td");
            const value = String(user[fieldname] ?? "");

            if (canEditSfr) {
                let input;

                if (fieldname === "permission") {
                    input = document.createElement("select");

                    ["", "Read", "Read/Write"].forEach(function (option) {
                        const element = document.createElement("option");
                        element.value = option;
                        element.textContent = option || "Select Permission";
                        input.appendChild(element);
                    });

                    input.value = value;
                } else {
                    input = document.createElement("input");
                    input.type = "text";
                    input.value = value;
                }

                input.className = "form-control";
                input.dataset.sfrField = fieldname;
                input.style.minWidth = "130px";
                input.style.width = "100%";

                td.appendChild(input);
            } else {
                td.textContent = value || "-";
            }

            row.appendChild(td);
        });

        tbody.appendChild(row);
    });

    table.appendChild(tbody);
    wrapper.appendChild(table);
    body.appendChild(wrapper);

    if (canEditSfr) {
        const actions = document.createElement("div");
        actions.className = "esp-vpn-resubmission-actions";
        actions.style.marginTop = "16px";
        actions.style.display = "flex";
        actions.style.justifyContent = "flex-end";

        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "btn btn-primary";
        saveButton.textContent = "Save Changes";

        const resubmitButton = document.createElement("button");
        resubmitButton.type = "button";
        resubmitButton.className = "btn btn-success";
        resubmitButton.textContent = "Resubmit";
        resubmitButton.style.marginLeft = "10px";

        function collectRows() {
            return Array.from(
                tbody.querySelectorAll("tr[data-sfr-row-name]")
            ).map(function (row) {
                const item = {
                    name: row.dataset.sfrRowName
                };

                ["folder_name", "company_email", "permission"]
                    .forEach(function (fieldname) {
                        const input = row.querySelector(
                            '[data-sfr-field="' + fieldname + '"]'
                        );

                        item[fieldname] = input ? input.value : "";
                    });

                return item;
            });
        }

        function hasUnsavedChanges() {
            return collectRows().some(function (item) {
                const original = doc.authorized_users.find(
                    function (row) {
                        return row.name === item.name;
                    }
                );

                if (!original) return true;

                return [
                    "folder_name",
                    "company_email",
                    "permission"
                ].some(function (fieldname) {
                    return item[fieldname] !==
                        String(original[fieldname] ?? "");
                });
            });
        }

        async function callSfrApi(method, payload) {
            const response = await fetch(
                "/api/method/employee_service_portal.api." +
                "sfr_resubmission." + method,
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "X-Frappe-CSRF-Token":
                            window.frappe?.csrf_token ||
                            window.csrf_token ||
                            ""
                    },
                    body: JSON.stringify(payload)
                }
            );

            const result = await response.json();

            if (
                !response.ok ||
                result.exc ||
                !result.message?.success
            ) {
                throw new Error(
                    result.message?.message ||
                    "Shared Folder Request operation failed."
                );
            }

            return result.message;
        }

        saveButton.addEventListener("click", async function () {
            if (saveButton.disabled) return;

            saveButton.disabled = true;
            resubmitButton.disabled = true;
            saveButton.textContent = "Saving...";

            try {
                const result = await callSfrApi(
                    "save_sfr_resubmission",
                    {
                        request_name: name,
                        authorized_users: collectRows()
                    }
                );

                if (sequence !== requestSequence || modal.hidden) {
                    return;
                }

                doc.authorized_users = result.authorized_users;

                frappe.show_alert({
                    message: "Shared Folder Request changes saved successfully.",
                    indicator: "green"
                });

            } catch (error) {
                frappe.msgprint(error.message);
            } finally {
                saveButton.disabled = false;
                resubmitButton.disabled = false;
                saveButton.textContent = "Save Changes";
            }
        });

        resubmitButton.addEventListener("click", function () {
            if (resubmitButton.disabled || saveButton.disabled) return;

            if (hasUnsavedChanges()) {
                frappe.show_alert({
                    message: "Please click Save Changes before resubmitting.",
                    indicator: "orange"
                }, 7);
                return;
            }

            const observer = new MutationObserver(function () {
                const confirmation = [
                    ...document.querySelectorAll(".modal.show")
                ].at(-1);

                const backdrop = [
                    ...document.querySelectorAll(".modal-backdrop.show")
                ].at(-1);

                if (confirmation) {
                    confirmation.style.setProperty(
                        "z-index", "100002", "important"
                    );
                }

                if (backdrop) {
                    backdrop.style.setProperty(
                        "z-index", "100001", "important"
                    );
                }

                if (confirmation) observer.disconnect();
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["class"]
            });

            frappe.confirm(
                "Resubmit this Shared Folder Request to IT Processing?",
                async function () {
                    resubmitButton.disabled = true;
                    saveButton.disabled = true;
                    resubmitButton.textContent = "Resubmitting...";

                    try {
                        const result = await callSfrApi(
                            "resubmit_sfr_request",
                            { request_name: name }
                        );

                        if (result.workflow_state !== "IT Processing") {
                            throw new Error("Unexpected workflow state.");
                        }

                        frappe.show_alert({
                            message: "Shared Folder Request resubmitted successfully.",
                            indicator: "green"
                        });

                        window.location.reload();

                    } catch (error) {
                        frappe.msgprint(error.message);
                        resubmitButton.disabled = false;
                        saveButton.disabled = false;
                        resubmitButton.textContent = "Resubmit";
                    }
                }
            );
        });

        actions.appendChild(saveButton);
        actions.appendChild(resubmitButton);
        body.appendChild(actions);
    }
}

        } catch (error) {
            if (sequence !== requestSequence || modal.hidden) return;
            body.textContent = error.message;
        }
    };
})();



/* ESP QUICK LINKS SIDEBAR MOVE V1 */
(function () {

    function moveQuickLinks() {
        const sidebar = document.querySelector(
            ".esp-corporate-sidebar"
        );

        const quickLinks = document.getElementById(
            "esp-quick-links"
        );

        if (!sidebar || !quickLinks) return;

        // Move the existing element, do not duplicate it.
        sidebar.appendChild(quickLinks);

        quickLinks.classList.add(
            "esp-quick-sidebar-mode"
        );

        console.log(
            "ESP Quick Links moved into sidebar."
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            moveQuickLinks,
            { once: true }
        );
    } else {
        moveQuickLinks();
    }

})();



/* ESP EMPLOYEE PROFILE POPUP V1 */
(function () {
    "use strict";

    function getEmployeeInfo() {
        const welcome = document.querySelector(
            ".esp-portal .esp-profile-heading h2"
        );

        const fields = {};

        document.querySelectorAll(
            ".esp-portal .esp-employee-info > div"
        ).forEach(function (row) {
            const label = row.querySelector("strong");
            const value = row.querySelector("span");

            if (!label || !value) return;

            fields[label.textContent.trim().toLowerCase()] =
                value.textContent.trim();
        });

        const name = welcome
            ? welcome.textContent.trim()
                .replace(/^Welcome,\s*/i, "")
                .replace(/!$/, "")
            : "";

        const profileImage = document.querySelector(
            ".esp-portal .esp-profile-photo img, " +
            ".esp-portal .esp-profile-image img"
        );

        return {
            name: name || "-",
            department: fields.department || "-",
            email: fields.email || "-",
            contact: fields.contact || "-",
            image: profileImage ? profileImage.getAttribute("src") : null
        };
    }

    function openEmployeeProfile() {
        if (document.getElementById("esp-employee-profile-modal")) {
            return;
        }

        const employee = getEmployeeInfo();

        const overlay = document.createElement("div");
        overlay.id = "esp-employee-profile-modal";
        overlay.className = "esp-profile-overlay";

        overlay.innerHTML = `
            <section class="esp-profile-dialog"
                     role="dialog"
                     aria-modal="true"
                     aria-labelledby="esp-profile-modal-title">

                <div class="esp-profile-modal-header">
                    <div>
                        <h2 id="esp-profile-modal-title">
                            Employee Profile
                        </h2>
                        <p>My employee information</p>
                    </div>

                    <button type="button"
                            class="esp-profile-close"
                            aria-label="Close employee profile">
                        &times;
                    </button>
                </div>

                <div class="esp-profile-modal-body">
                    <div class="esp-profile-identity">
                        <div class="esp-profile-avatar">
                            <span>👤</span>
                        </div>

                        <div>
                            <h3 data-profile-name></h3>
                            <p>Employee Information</p>
                        </div>
                    </div>

                    <div class="esp-profile-fields">
                        <div class="esp-profile-field">
                            <label>Employee Name</label>
                            <span data-profile-field="name"></span>
                        </div>

                        <div class="esp-profile-field">
                            <label>Department</label>
                            <span data-profile-field="department"></span>
                        </div>

                        <div class="esp-profile-field">
                            <label>Email Address</label>
                            <span data-profile-field="email"></span>
                        </div>

                        <div class="esp-profile-field">
                            <label>Contact Number</label>
                            <span data-profile-field="contact"></span>
                        </div>
                    </div>

                    <div class="esp-profile-modal-footer">
                        <button type="button"
                                class="esp-profile-done">
                            Close
                        </button>
                    </div>
                </div>
            </section>
        `;

        overlay.querySelector("[data-profile-name]").textContent =
            employee.name;

        ["name", "department", "email", "contact"].forEach(
            function (key) {
                overlay.querySelector(
                    '[data-profile-field="' + key + '"]'
                ).textContent = employee[key];
            }
        );

        if (employee.image) {
            const avatar = overlay.querySelector(
                ".esp-profile-avatar"
            );

            const img = document.createElement("img");
            img.src = employee.image;
            img.alt = "Employee profile photo";

            avatar.replaceChildren(img);
        }

        document.body.appendChild(overlay);

        const closeButton = overlay.querySelector(
            ".esp-profile-close"
        );

        function closeModal() {
            document.removeEventListener("keydown", onKeydown);
            overlay.remove();
        }

        function onKeydown(event) {
            if (event.key === "Escape") {
                closeModal();
            }

            if (event.key === "Tab") {
                const buttons = Array.from(
                    overlay.querySelectorAll("button")
                );

                const first = buttons[0];
                const last = buttons[buttons.length - 1];

                if (event.shiftKey &&
                    document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey &&
                    document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        overlay.querySelectorAll(
            ".esp-profile-close, .esp-profile-done"
        ).forEach(function (button) {
            button.addEventListener("click", closeModal);
        });

        overlay.addEventListener("click", function (event) {
            if (event.target === overlay) {
                closeModal();
            }
        });

        document.addEventListener("keydown", onKeydown);
        closeButton.focus();
    }

    // Delegated listener works after Quick Links moves to the sidebar.
    document.addEventListener("click", function (event) {
        const target = event.target.closest(
            '.esp-corporate-sidebar [data-action="employee-profile"]'
        );

        if (!target) return;

        event.preventDefault();
        openEmployeeProfile();
    });
})();



/* ESP CHANGE PASSWORD POPUP V1 */
(function () {
    "use strict";

    const endpoint =
        "/api/method/frappe.core.doctype.user.user.update_password";

    let activeModal = null;

    function openPasswordDialog() {
        if (activeModal) return;

        const previousFocus = document.activeElement;

        const overlay = document.createElement("div");
        overlay.id = "esp-change-password-modal";
        overlay.className = "esp-password-overlay";

        overlay.innerHTML = `
          <section class="esp-password-dialog"
                   role="dialog"
                   aria-modal="true"
                   aria-labelledby="esp-password-title">

            <div class="esp-password-header">
              <div>
                <h2 id="esp-password-title">
                  Change My Password
                </h2>
                <p>Update your login password securely</p>
              </div>
              <button type="button"
                      class="esp-password-close"
                      aria-label="Close">
                &times;
              </button>
            </div>

            <form class="esp-password-form">

              <div class="esp-password-field">
                <label for="esp-current-password">
                  Current Password
                </label>
                <div class="esp-password-input-wrap">
                  <input id="esp-current-password"
                         type="password"
                         name="current-password"
                         autocomplete="current-password"
                         required>
                  <button type="button"
                          class="esp-password-toggle"
                          aria-label="Show current password">
                    Show
                  </button>
                </div>
              </div>

              <div class="esp-password-field">
                <label for="esp-new-password">
                  New Password
                </label>
                <div class="esp-password-input-wrap">
                  <input id="esp-new-password"
                         type="password"
                         name="new-password"
                         autocomplete="new-password"
                         required>
                  <button type="button"
                          class="esp-password-toggle"
                          aria-label="Show new password">
                    Show
                  </button>
                </div>
              </div>

              <div class="esp-password-field">
                <label for="esp-confirm-password">
                  Confirm New Password
                </label>
                <div class="esp-password-input-wrap">
                  <input id="esp-confirm-password"
                         type="password"
                         name="confirm-password"
                         autocomplete="new-password"
                         required>
                  <button type="button"
                          class="esp-password-toggle"
                          aria-label="Show confirmation password">
                    Show
                  </button>
                </div>
              </div>

              <label class="esp-password-option">
                <input type="checkbox"
                       class="esp-password-logout">
                Sign out other active sessions
              </label>

              <div class="esp-password-status"
                   role="status"
                   aria-live="polite"></div>

              <div class="esp-password-actions">
                <button type="button"
                        class="esp-password-cancel">
                  Cancel
                </button>
                <button type="submit"
                        class="esp-password-submit">
                  Update Password
                </button>
              </div>
            </form>
          </section>
        `;

        document.body.appendChild(overlay);
        activeModal = overlay;

        const form = overlay.querySelector(
            ".esp-password-form"
        );

        const current = overlay.querySelector(
            "#esp-current-password"
        );

        const next = overlay.querySelector(
            "#esp-new-password"
        );

        const confirm = overlay.querySelector(
            "#esp-confirm-password"
        );

        const logout = overlay.querySelector(
            ".esp-password-logout"
        );

        const status = overlay.querySelector(
            ".esp-password-status"
        );

        const submit = overlay.querySelector(
            ".esp-password-submit"
        );

        let busy = false;

        function setStatus(message, success) {
            status.textContent = message;
            status.classList.toggle(
                "is-success",
                !!success
            );
        }

        function closeModal() {
            if (busy) return;

            document.removeEventListener(
                "keydown",
                onKeydown
            );

            form.reset();
            overlay.remove();
            activeModal = null;

            if (previousFocus &&
                typeof previousFocus.focus === "function") {
                previousFocus.focus();
            }
        }

        function onKeydown(event) {
            if (event.key === "Escape") {
                closeModal();
                return;
            }

            if (event.key !== "Tab") return;

            const focusable = Array.from(
                overlay.querySelectorAll(
                    'button:not(:disabled), ' +
                    'input:not(:disabled)'
                )
            );

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey &&
                document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey &&
                       document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }

        overlay.querySelectorAll(
            ".esp-password-close, .esp-password-cancel"
        ).forEach(function (button) {
            button.addEventListener(
                "click",
                closeModal
            );
        });

        overlay.addEventListener(
            "click",
            function (event) {
                if (event.target === overlay) {
                    closeModal();
                }
            }
        );

        overlay.querySelectorAll(
            ".esp-password-toggle"
        ).forEach(function (button) {
            button.addEventListener(
                "click",
                function () {
                    const input =
                        button.parentElement.querySelector("input");

                    const showing = input.type === "password";
                    input.type = showing ? "text" : "password";
                    button.textContent = showing ? "Hide" : "Show";
                    button.setAttribute(
                        "aria-label",
                        (showing ? "Hide" : "Show") + " password"
                    );
                }
            );
        });

        form.addEventListener(
            "submit",
            async function (event) {
                event.preventDefault();

                if (busy) return;

                const oldPassword = current.value;
                const newPassword = next.value;
                const confirmPassword = confirm.value;

                setStatus("", false);

                if (!oldPassword) {
                    setStatus("Current password is required.");
                    current.focus();
                    return;
                }

                if (!newPassword) {
                    setStatus("New password is required.");
                    next.focus();
                    return;
                }

                if (newPassword !== confirmPassword) {
                    setStatus("New passwords do not match.");
                    confirm.focus();
                    return;
                }

                if (newPassword === oldPassword) {
                    setStatus(
                        "New password must differ from the current password."
                    );
                    next.focus();
                    return;
                }

                busy = true;
                submit.disabled = true;
                submit.textContent = "Updating...";

                try {
                    const csrf =
                        window.frappe?.csrf_token ||
                        document.querySelector(
                            'meta[name="csrf-token"]'
                        )?.content;

                    const headers = {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    };

                    if (csrf) {
                        headers["X-Frappe-CSRF-Token"] = csrf;
                    }

                    const response = await fetch(endpoint, {
                        method: "POST",
                        credentials: "same-origin",
                        headers: headers,
                        body: JSON.stringify({
                            old_password: oldPassword,
                            new_password: newPassword,
                            logout_all_sessions:
                                logout.checked ? 1 : 0
                        })
                    });

                    const result = await response.json();

                    if (!response.ok ||
                        result.exc ||
                        result.exc_type) {
                        const details = Array.isArray(
                            result._server_messages
                        ) ? result._server_messages : [];

                        let serverMessage = "";

                        if (typeof result._server_messages === "string") {
                            try {
                                const messages =
                                    JSON.parse(result._server_messages);

                                if (messages.length) {
                                    const parsed =
                                        JSON.parse(messages[0]);
                                    serverMessage = parsed.message || "";
                                }
                            } catch (_) {}
                        }

                        throw new Error(
                            serverMessage ||
                            result.message?.message ||
                            "Unable to update password. Check your current password and password policy."
                        );
                    }

                    current.value = "";
                    next.value = "";
                    confirm.value = "";

                    setStatus(
                        "Password updated successfully.",
                        true
                    );

                    const returnLink = document.createElement("a");
                    returnLink.href = "/employee-portal";
                    returnLink.textContent = "Return to Employee Portal";
                    returnLink.className = "esp-password-return-link";
                    returnLink.style.cssText =
                        "display:block;margin-top:12px;" +
                        "color:#174a73;font-weight:700;" +
                        "text-decoration:underline;";

                    status.appendChild(returnLink);

                    submit.textContent = "Updated";
                    overlay.querySelectorAll(
                        ".esp-password-toggle"
                    ).forEach(button => {
                        button.disabled = true;
                    });

                    overlay.querySelectorAll(
                        ".esp-password-close, .esp-password-cancel"
                    ).forEach(button => {
                        button.textContent =
                            button.classList.contains(
                                "esp-password-cancel"
                            ) ? "Close" : "×";
                    });

                } catch (error) {
                    setStatus(
                        error.message ||
                        "Unable to update password.",
                        false
                    );
                } finally {
                    busy = false;
                    if (submit.textContent !== "Updated") {
                        submit.disabled = false;
                        submit.textContent = "Update Password";
                    }
                }
            }
        );

        document.addEventListener(
            "keydown",
            onKeydown
        );

        current.focus();
    }

    document.addEventListener(
        "click",
        function (event) {
            const target = event.target.closest(
                '.esp-corporate-sidebar [data-action="change-password"]'
            );

            if (!target) return;

            event.preventDefault();
            openPasswordDialog();
        }
    );
})();



/* ESP IT MANAGER SIDEBAR LINK V1 */
(function () {
    "use strict";

    function installITManagerSidebarLink() {
        const sidebar = document.querySelector(
            ".esp-corporate-sidebar"
        );

        const link = document.getElementById(
            "esp-it-manager-sidebar-link"
        );

        if (!sidebar || !link) return;

        if (link.parentElement === sidebar) return;

        const meetingLink = Array.from(
            sidebar.querySelectorAll(".esp-sidebar-link")
        ).find(function (item) {
            return item.textContent.trim() === "Meeting Room";
        });

        if (meetingLink) {
            meetingLink.insertAdjacentElement("afterend", link);
        } else {
            sidebar.appendChild(link);
        }

        link.style.display = "flex";
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            installITManagerSidebarLink
        );
    } else {
        installITManagerSidebarLink();
    }
})();
