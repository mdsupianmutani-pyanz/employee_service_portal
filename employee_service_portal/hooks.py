app_name = "employee_service_portal"
app_title = "Employee Service Portal"
app_publisher = "Cuscapi Berhad"
app_description = "Internal Employee Request and Approval Management Portal"
app_email = "mdsupian.mutani@cuscapi.com"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
add_to_apps_screen = [
 	{
 		"name": "employee_service_portal",
 		"logo": "/assets/employee_service_portal/images/frappe_icon.png",
 		"title": "Employee Service Portal",
 		"route": "/desk/employee-service-portal",
 	}
 ]

# The dock, the rail down the left of the desk, is a document rather than a hook. Author it in
# Manage Dock on a developer-mode site and press Export to App, and it is written to
# `employee_service_portal/dock/employee_service_portal/employee_service_portal.json` for git to carry. An app that ships none has no
# rail: its sidebar gets a switcher in the header instead.
#
# A companion app, one that extends a host app rather than standing on its own, says so with
# `mount_on` on that same record, and its entries are appended to the host's rail. Mounting keeps
# the companion off the apps screen, so it takes precedence over any add_to_apps_screen above.

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/employee_service_portal/css/employee_service_portal.css"
app_include_js = "/assets/employee_service_portal/js/employee_service_portal.js"

# include js, css files in header of web template
# web_include_css = "/assets/employee_service_portal/css/employee_service_portal.css"
# web_include_js = "/assets/employee_service_portal/js/employee_service_portal.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "employee_service_portal/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_kanban_js = {"doctype" : "public/js/doctype_kanban.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "employee_service_portal/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "employee_service_portal.utils.jinja_methods",
# 	"filters": "employee_service_portal.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "employee_service_portal.install.before_install"
# after_install = "employee_service_portal.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "employee_service_portal.uninstall.before_uninstall"
# after_uninstall = "employee_service_portal.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "employee_service_portal.utils.before_app_install"
# after_app_install = "employee_service_portal.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "employee_service_portal.utils.before_app_uninstall"
# after_app_uninstall = "employee_service_portal.utils.after_app_uninstall"

# Build
# ------------------
# To hook into the build process

# after_build = "employee_service_portal.build.after_build"

# To hook into the build process of other apps
# The list of apps being built is passed as an argument

# after_app_build = "employee_service_portal.build.after_app_build"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "employee_service_portal.notifications.get_notification_config"

# Awesome Bar
# -----------
# Extra search results: list of dicts with label, description, route, index.
# route: ["List", "ToDo"], "/desk/docs/some/page", or "https://example.com"
# awesomebar_search = ["employee_service_portal.search.awesomebar_results"]

# Permissions
# -----------
# Permissions evaluated in scripted ways

permission_query_conditions = {
    "VPN ACCESS REQUEST": "employee_service_portal.permissions.vpn_access.get_permission_query_conditions",
}

has_permission = {
    "VPN ACCESS REQUEST": "employee_service_portal.permissions.vpn_access.has_permission",
}

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"employee_service_portal.tasks.all"
# 	],
# 	"daily": [
# 		"employee_service_portal.tasks.daily"
# 	],
# 	"hourly": [
# 		"employee_service_portal.tasks.hourly"
# 	],
# 	"weekly": [
# 		"employee_service_portal.tasks.weekly"
# 	],
# 	"monthly": [
# 		"employee_service_portal.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "employee_service_portal.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
# extend_doctype_class = {
# 	"Task": "employee_service_portal.custom.task.CustomTaskMixin"
# }

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "employee_service_portal.event.get_events"
# }
override_whitelisted_methods = {
    "frappe.website.doctype.web_form.web_form.accept":
        "employee_service_portal.api.vpn_web_form.accept"
}
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "employee_service_portal.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["employee_service_portal.utils.before_request"]
# after_request = ["employee_service_portal.utils.after_request"]

# Job Events
# ----------
# before_job = ["employee_service_portal.utils.before_job"]
# after_job = ["employee_service_portal.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"employee_service_portal.auth.validate"
# ]

# on_social_login = "employee_service_portal.auth.on_social_login"

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []

scheduler_events = {
    "cron": {
        "*/5 * * * *": [
            "employee_service_portal.api.meeting_room.complete_expired_bookings"
        ]
    }
}



# ============================================================
# ESP WORKFLOW NOTIFICATIONS AFTER SUBMISSION V1
# ============================================================

doc_events = {
    "VPN ACCESS REQUEST": {
        "on_update_after_submit":
            "employee_service_portal.workflow_notifications.notify_after_submit"
    },
    "SHARED FOLDER REQUEST": {
        "on_update_after_submit":
            "employee_service_portal.workflow_notifications.notify_after_submit"
    }
}

# END ESP WORKFLOW NOTIFICATIONS AFTER SUBMISSION V1


# ============================================================
# ESP FIXTURES (version-controlled DB records)
# ============================================================
fixtures = [
    {
        "dt": "Custom Field",
        "filters": [
            [
                "name",
                "in",
                [
                    "SHARED FOLDER REQUEST-workflow_state",
                    "VPN ACCESS REQUEST-workflow_state",
                    "User-department",
                    "User-manager_name",
                    "User-manager_email",
                    "Employee-managername",
                    "Employee-manageremail",
                ],
            ]
        ],
    },
    {
        "dt": "Property Setter",
        "filters": [
            [
                "doc_type",
                "in",
                [
                    "SHARED FOLDER REQUEST",
                    "Shared Folder Requirement",
                    "VPN ACCESS REQUEST",
                    "VPN Access Requirement",
                ],
            ]
        ],
    },
    {
        "dt": "Role",
        "filters": [
            [
                "name",
                "in",
                ["Employee Portal User", "IT MANAGER", "MANAGER", "Tech INFRA"],
            ]
        ],
    },
    {
        "dt": "Workflow State",
        "filters": [
            [
                "name",
                "in",
                [
                    "Completed",
                    "DRAFT",
                    "Implementer INFRA",
                    "IT Manager Approve",
                    "IT Processing",
                    "Manager Approved",
                    "Manager Rejected",
                    "Rejected",
                    "Resubmission Required",
                    "Submitted",
                ],
            ]
        ],
    },
    {
        "dt": "Workflow Action Master",
        "filters": [
            [
                "name",
                "in",
                [
                    "Approve",
                    "Claim",
                    "Complete",
                    "Reject",
                    "Request Resubmission",
                    "Resubmit",
                    "Start Implementation",
                    "Submit",
                ],
            ]
        ],
    },
    {
        "dt": "Web Page",
        "filters": [
            ["name", "in", ["employee-service-portal", "it-manager-dashboard"]]
        ],
    },
    {
        "dt": "Web Form",
        "filters": [
            [
                "name",
                "in",
                [
                    "meeting-room-booking-form",
                    "shared-folder-request-form",
                    "vpn-access-request-form",
                ],
            ]
        ],
    },
    {
        "dt": "Workflow",
        "filters": [
            ["name", "in", ["SHARED FOLDER REQUEST", "VPN ACCESS REQUEST"]]
        ],
    },
    {
        "dt": "Notification",
        "filters": [
            ["document_type", "in", ["SHARED FOLDER REQUEST", "VPN ACCESS REQUEST"]]
        ],
    },
    {
        "dt": "Client Script",
        "filters": [
            [
                "dt",
                "in",
                [
                    "MEETING ROOM",
                    "MEETING ROOM BOOKING",
                    "SHARED FOLDER REQUEST",
                    "VPN ACCESS REQUEST",
                ],
            ]
        ],
    },
    {
        "dt": "Server Script",
        "filters": [
            [
                "reference_doctype",
                "in",
                [
                    "MEETING ROOM BOOKING",
                    "SHARED FOLDER REQUEST",
                    "VPN ACCESS REQUEST",
                ],
            ]
        ],
    },
]
# END ESP FIXTURES
