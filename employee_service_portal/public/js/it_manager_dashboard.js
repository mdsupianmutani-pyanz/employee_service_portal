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

                // ESP REASSIGNMENT SERVICE IDENTIFIER V1
                row.dataset.requestService =
                    request.request_service || "";

                const name = request.name || "";
                const employee = request.employee_name || "-";
                const department = request.employee_department || "-";
                const status = request.status ||
                    request.workflow_state || "-";

                const modified = request.modified
                    ? String(request.modified).slice(0, 16)
                    : "-";

                // ESP CURRENT ASSIGNEE RENDER V1
                const currentAssignee =
                    request.current_assignee_name || "—";

                const values = [
                    name,
                    employee,
                    department,
                    status,
                    currentAssignee,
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

// ESP IT STATUS COLOURS V1
const status = String(value || "").trim();

const statusClasses = {
    "DRAFT": "draft",
    "Draft": "draft",
    "Submitted": "submitted",
    "Manager Approved": "manager-approved",
    "Manager Rejected": "rejected",
    "IT Manager Approve": "manager-approved",
    "IT Processing": "it-processing",
    "Implementer INFRA": "implementer",
    "Completed": "completed",
    "Rejected": "rejected",
    "Resubmission Required": "resubmission",
    "Booked": "booked",
    "Cancelled": "cancelled"
};

const statusClass = statusClasses[status];

if (statusClass) {
    cell.classList.add(
        "esp-status-" + statusClass
    );
}

                        }
                    }

                    row.appendChild(cell);

                });

                // ESP REASSIGNMENT INLINE ACTION V3
                const actionCell = document.createElement("td");

                const eligibleStates = {
                    "VPN ACCESS REQUEST": [
                        "Submitted",
                        "Manager Approved",
                        "IT Processing"
                    ],
                    "SHARED FOLDER REQUEST": [
                        "Submitted",
                        "IT Processing",
                        "IT Manager Approve",
                        "Implementer INFRA"
                    ]
                };

                const doctype = request.request_service || "";

                if (
                    eligibleStates[doctype] &&
                    eligibleStates[doctype].includes(status)
                ) {
                    const button = document.createElement("button");

                    button.type = "button";
                    button.className = "esp-reassign-action-btn";
                    button.textContent = "Reassign";

                    button.dataset.doctype = doctype;
                    button.dataset.requestName = name;

                    button.addEventListener("click", function () {
                        console.log(
                            "ESP Reassignment selected:",
                            doctype,
                            name
                        );
                    });

                    actionCell.appendChild(button);
                } else {
                    actionCell.textContent = "—";
                }

                row.appendChild(actionCell);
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

        /* ESP IT FILTER SCROLL FIX V1 */
function loadDashboard() {

            if (loading && content?.dataset.espLoaded !== "1") {
                loading.style.display = "block";
                loading.textContent = "Loading IT Manager Dashboard...";
            }

            if (content && content.dataset.espLoaded !== "1") {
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
                        content.dataset.espLoaded = "1";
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
    initializeITDashboard();

})();


/* ESP IT DASHBOARD AUTO OPEN V1 */
(function () {
    function autoOpenITDashboard() {
        const container = document.getElementById(
            "esp-it-dashboard-container"
        );

        if (!container) return;

        const toggle = container.querySelector(
            ".esp-it-dashboard-toggle"
        );

        if (toggle && toggle.getAttribute("aria-expanded") !== "true") {
            toggle.click();
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            autoOpenITDashboard
        );
    } else {
        autoOpenITDashboard();
    }
})();







/* =========================================================
   ESP REASSIGNMENT MODAL READ ONLY V1
   ========================================================= */

(function () {
    "use strict";

    const API =
        "employee_service_portal.api.case_reassignment";

    const modal = document.getElementById(
        "esp-reassign-modal"
    );

    if (!modal || modal.dataset.espInitialized === "1") {
        return;
    }

    modal.dataset.espInitialized = "1";

    const get = selector => modal.querySelector(selector);

    const userSelect = get("[data-reassign-user]");
    const reasonInput = get("[data-reassign-reason]");
    const historyContainer = get("[data-reassign-history]");
    const submitButton = get(".esp-reassign-submit");

    let activeRequest = null;
    let loading = false;

    function setText(selector, value) {
        const element = get(selector);
        if (element) element.textContent = value || "-";
    }

    function closeModal() {
        if (loading) return;

        modal.style.display = "none";
        activeRequest = null;
        reasonInput.value = "";
    }

    function renderHistory(records) {
        historyContainer.replaceChildren();

        if (!records || !records.length) {
            historyContainer.textContent =
                "No reassignment history.";
            return;
        }

        records.forEach(record => {
            const item = document.createElement("div");
            item.className = "esp-reassign-history-item";

            const heading = document.createElement("strong");
            heading.textContent =
                (record.previous_assignee || "Unassigned")
                + " → "
                + (record.new_assignee || "-");

            const details = document.createElement("div");
            details.textContent =
                "By: " + (record.reassigned_by || "-")
                + " | " + (record.reassigned_on || "-");

            const reason = document.createElement("p");
            reason.textContent =
                record.reason || "No reason recorded.";

            item.append(heading, details, reason);
            historyContainer.appendChild(item);
        });
    }

    async function openModal(doctype, requestName) {
        if (loading) return;

        activeRequest = { doctype, requestName };

        setText("[data-reassign-request]", requestName);
        setText("[data-reassign-service]", doctype);
        setText("[data-reassign-state]", "Loading...");
        setText("[data-reassign-current]", "Loading...");

        userSelect.replaceChildren(
            new Option("Loading authorized users...", "")
        );
        userSelect.disabled = true;

        reasonInput.value = "";
        reasonInput.disabled = true;

        // ESP REASSIGNMENT SUBMIT V2
        submitButton.disabled = true;
        submitButton.title = "Loading reassignment details...";

        historyContainer.textContent = "Loading history...";

        modal.style.display = "flex";
        loading = true;

        try {
            const [optionsResponse, historyResponse] =
                await Promise.all([
                    frappe.call({
                        method: API + ".get_reassignment_options",
                        type: "GET",
                        args: {
                            doctype,
                            request_name: requestName
                        }
                    }),
                    frappe.call({
                        method: API + ".get_reassignment_history",
                        type: "GET",
                        args: {
                            doctype,
                            request_name: requestName
                        }
                    })
                ]);

            const options = optionsResponse.message || {};

            if (
                !activeRequest ||
                activeRequest.doctype !== doctype ||
                activeRequest.requestName !== requestName
            ) return;

            setText(
                "[data-reassign-state]",
                options.workflow_state
            );

            setText(
                "[data-reassign-current]",
                options.current_assignee_name ||
                options.current_assignee ||
                "Unassigned"
            );

            userSelect.replaceChildren(
                new Option("Select authorized user", "")
            );

            (options.users || []).forEach(user => {
                userSelect.add(
                    new Option(user.label, user.value)
                );
            });

            userSelect.disabled = false;
            reasonInput.disabled = false;

            submitButton.disabled = false;
            submitButton.title = "";

            renderHistory(historyResponse.message || []);

        } catch (error) {
            console.error(
                "Unable to load reassignment details:",
                error
            );

            setText(
                "[data-reassign-state]",
                "Unable to load"
            );

            historyContainer.textContent =
                "Unable to load reassignment details.";

        } finally {
            loading = false;
        }
    }

    document.addEventListener("click", function (event) {
        const button = event.target.closest(
            ".esp-reassign-action-btn"
        );

        if (!button) return;

        const dashboard = document.getElementById(
            "esp-it-dashboard-container"
        );

        if (!dashboard || !dashboard.contains(button)) {
            return;
        }

        event.preventDefault();

        openModal(
            button.dataset.doctype,
            button.dataset.requestName
        );
    });

    get(".esp-reassign-close")
        ?.addEventListener("click", closeModal);

    get(".esp-reassign-cancel")
        ?.addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", function (event) {
        if (
            event.key === "Escape" &&
            modal.style.display !== "none"
        ) {
            closeModal();
        }
    });


    // =====================================================
    // ESP REASSIGNMENT CONFIRM AND SUBMIT V2
    // =====================================================

    let submitting = false;

    submitButton.addEventListener("click", async function () {

        if (submitting || loading || !activeRequest) return;

        const newAssignee = userSelect.value;
        const reason = reasonInput.value.trim();

        if (!newAssignee) {
            frappe.msgprint("Please select a new assignee.");
            userSelect.focus();
            return;
        }

        if (!reason) {
            frappe.msgprint("Please enter a reassignment reason.");
            reasonInput.focus();
            return;
        }

        const confirmed = window.confirm(
            "Confirm case reassignment?\n\n" +
            "Request: " + activeRequest.requestName + "\n" +
            "New Assignee: " + newAssignee + "\n\n" +
            "This action will be recorded in Reassignment History."
        );

        if (!confirmed) return;

        submitting = true;
        loading = true;

        submitButton.disabled = true;
        submitButton.textContent = "Reassigning...";

        const request = { ...activeRequest };

        try {

            const response = await frappe.call({
                method: API + ".reassign_case",
                type: "POST",
                args: {
                    doctype: request.doctype,
                    request_name: request.requestName,
                    new_assignee: newAssignee,
                    reason: reason
                }
            });

            if (!response.message?.success) {
                throw new Error(
                    "The server did not confirm reassignment."
                );
            }

            frappe.show_alert({
                message: "Case reassigned successfully.",
                indicator: "green"
            });

            // Refresh the reassignment history.
            const historyResponse = await frappe.call({
                method: API + ".get_reassignment_history",
                type: "GET",
                args: {
                    doctype: request.doctype,
                    request_name: request.requestName
                }
            });

            renderHistory(historyResponse.message || []);

            // Refresh current assignee and eligible users.
            const optionsResponse = await frappe.call({
                method: API + ".get_reassignment_options",
                type: "GET",
                args: {
                    doctype: request.doctype,
                    request_name: request.requestName
                }
            });

            const options = optionsResponse.message || {};

            setText(
                "[data-reassign-current]",
                options.current_assignee_name ||
                options.current_assignee ||
                "Unassigned"
            );

            userSelect.replaceChildren(
                new Option("Select authorized user", "")
            );

            (options.users || []).forEach(user => {
                userSelect.add(
                    new Option(user.label, user.value)
                );
            });

            reasonInput.value = "";

            // Refresh dashboard statistics and request list.
            const dashboardRefresh = document.querySelector(
                "#esp-it-dashboard-container .esp-it-filter-apply"
            );

            if (dashboardRefresh) {
                dashboardRefresh.click();
            }

        } catch (error) {

            console.error(
                "ESP Case Reassignment failed:",
                error
            );

            frappe.msgprint(
                "Unable to complete reassignment. " +
                "Please review the error and try again."
            );

        } finally {

            submitting = false;
            loading = false;

            submitButton.disabled = false;
            submitButton.textContent = "Confirm Reassignment";
        }
    });


})();

/* END ESP REASSIGNMENT MODAL READ ONLY V1 */



/* =========================================================
   ESP IT OVERVIEW TOGGLE JS V1
   ========================================================= */

(function () {
    "use strict";

    function initializeOverviewToggle() {

        const container = document.getElementById(
            "esp-it-dashboard-container"
        );

        if (!container) return;

        const content = container.querySelector(
            ".esp-it-content"
        );

        if (!content) return;

        if (content.dataset.overviewToggleInitialized === "1") {
            return;
        }

        const titles = [
            "VPN Access Requests",
            "Meeting Room Overview",
            "Shared Folder Requests"
        ];

        const sections = [];

        titles.forEach(title => {

            const heading = [
                ...content.querySelectorAll(
                    ".esp-it-section-title"
                )
            ].find(el => el.textContent.trim() === title);

            if (!heading) return;

            const header = heading.closest(
                ".esp-it-section-header"
            );

            const grid = header?.nextElementSibling;

            if (header && grid) {
                sections.push(header, grid);
            }
        });

        if (sections.length !== 6) {
            console.warn(
                "ESP Overview: KPI sections not found."
            );
            return;
        }

        const toggle = document.createElement("button");

        toggle.type = "button";
        toggle.className = "esp-it-overview-toggle-btn";
        toggle.setAttribute("aria-expanded", "false");

        function setExpanded(expanded) {

            // ESP OVERVIEW COMPLETE COLLAPSE FIX V2
            sections.forEach(section => {
                section.style.setProperty(
                    "display",
                    expanded ? "" : "none",
                    expanded ? "" : "important"
                );
            });

            toggle.setAttribute(
                "aria-expanded",
                String(expanded)
            );

            toggle.textContent = expanded
                ? "▴  Hide Dashboard Overview"
                : "▾  Show Dashboard Overview";
        }

        toggle.addEventListener("click", function () {
            const expanded =
                toggle.getAttribute("aria-expanded") === "true";

            setExpanded(!expanded);
        });

        sections[0].parentNode.insertBefore(
            toggle,
            sections[0]
        );

        content.dataset.overviewToggleInitialized = "1";

        // Collapsed by default.
        setExpanded(false);
    }

    function start() {
        initializeOverviewToggle();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            start
        );
    } else {
        start();
    }

})();

/* END ESP IT OVERVIEW TOGGLE JS V1 */
