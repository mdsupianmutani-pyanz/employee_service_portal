// Employee Service Portal
// Role-based Number Card visibility and styling.
//
// Server-side permissions remain the actual security layer.
// This script only controls Workspace UI visibility.

(() => {
    function apply_portal_visibility() {
        const route = frappe.get_route();

        if (
            !route ||
            route[0] !== "Workspaces" ||
            route[1] !== "Employee Service Portal"
        ) {
            return;
        }

        const roles = frappe.user_roles || [];

        const is_manager = roles.includes("MANAGER");
        const is_it_manager = roles.includes("IT MANAGER");

        const is_system_manager =
            frappe.session.user === "Administrator" ||
            roles.includes("System Manager");


        // ---------------------------------------------
        // NUMBER CARD VISIBILITY + STYLING
        // ---------------------------------------------

        $(".number-widget-box").each(function () {
            const widget = $(this);
            const block = widget.closest(".ce-block");
            const label = widget.find(".widget-title").text().trim();
       
        // -----------------------------------------
	// CARD NAVIGATION
	// -----------------------------------------

	if (label === "My Requests") {
    	widget.css("cursor", "pointer");

    	widget.off("click.esp").on("click.esp", function () {
        frappe.route_options = {
            requester: frappe.session.user
        };

        frappe.set_route(
            "List",
            "VPN ACCESS REQUEST",
            "List"
        );
   	 });
	}

            // -----------------------------------------
            // ROLE VISIBILITY
            // -----------------------------------------

            // Available to all portal users
            if (label === "My Requests") {
                block.show();
            }

            // Reporting Manager
            if (label === "Pending Approval") {
                block.toggle(
                    is_manager || is_system_manager
                );
            }

            // IT Manager
            if (
                label === "In Progress" ||
                label === "Completed"
            ) {
                block.toggle(
                    is_it_manager || is_system_manager
                );
            }


            // -----------------------------------------
            // CARD STYLING
            // -----------------------------------------

            widget.css({
                "border": "1px solid #d8e6f3",
                "border-radius": "14px",
                "background":
                    "linear-gradient(135deg, #f5faff 0%, #eaf4ff 100%)",
                "box-shadow":
                    "0 2px 8px rgba(23, 74, 115, 0.08)",
                "transition": "all 0.2s ease"
            });

            widget.find(".widget-title").css({
                "color": "#174a73",
                "font-weight": "600",
                "white-space": "normal",
                "overflow": "visible",
                "text-overflow": "unset",
                "line-height": "1.3"
            });

            widget.find(".widget-label").css({
                "white-space": "normal",
                "overflow": "visible"
            });

            widget.find(".number").css({
                "color": "#174a73",
                "font-weight": "700"
            });
        });
    }


    // Workspace blocks are rendered dynamically.
    const observer = new MutationObserver(() => {
        apply_portal_visibility();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });


    // Initial rendering checks.
    setTimeout(apply_portal_visibility, 500);
    setTimeout(apply_portal_visibility, 1500);
})();
