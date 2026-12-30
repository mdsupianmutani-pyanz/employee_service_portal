
/* ESP WEBSITE USER LOGIN REDIRECT FIX V2 - FRAPPE 16 */

(function () {
    "use strict";

    if (window.location.pathname !== "/login") {
        return;
    }

    function installESPLoginFix() {

        if (!window.jQuery) {
            return;
        }

        if (window.__espLoginFixV2) {
            return;
        }

        window.__espLoginFixV2 = true;

        window.jQuery.ajaxPrefilter(function (options) {

            const originalFilter = options.dataFilter;

            options.dataFilter = function (rawData, type) {

                if (typeof originalFilter === "function") {
                    rawData = originalFilter.call(
                        this, rawData, type
                    );
                }

                if (typeof rawData !== "string") {
                    return rawData;
                }

                try {
                    const data = JSON.parse(rawData);

                    // Only modify authenticated ESP Website User logins.
                    // The ESP server hook must explicitly supply redirect_to.
                    if (
                        data.message === "No App" &&
                        data.redirect_to === "/employee-portal"
                    ) {

                        // Override HRMS default-app destination.
                        data.home_page = "/employee-portal";

                        // Prevent previously visited Desk pages
                        // from taking precedence.
                        try {
                            localStorage.removeItem("last_visited");
                        } catch (error) {
                            // Storage may be unavailable.
                        }

                        console.info(
                            "ESP login destination:",
                            data.home_page
                        );

                        return JSON.stringify(data);
                    }

                } catch (error) {
                    // Preserve unrelated AJAX responses unchanged.
                }

                return rawData;
            };
        });

        console.info("ESP Login Redirect V2 installed.");
    }

    if (window.jQuery) {
        installESPLoginFix();
    } else {
        document.addEventListener(
            "DOMContentLoaded",
            installESPLoginFix,
            { once: true }
        );
    }

})();
