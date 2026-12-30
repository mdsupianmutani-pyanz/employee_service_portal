# Central Service Registry for Employee Service Portal

SERVICES = {
    "meeting_room": {
        "title": "Meeting Room Booking",
        "doctype": "MEETING ROOM BOOKING",
        "enabled": True,
        "create_roles": ["Employee"],
        "view_roles": [
            "Employee", "MANAGER", "IT MANAGER",
            "System Manager", "Tech INFRA"
        ],
        "workflow_field": None,
        "approval_roles": [],
        "assignment_fields": {}
    },

    "shared_folder": {
        "title": "Shared Folder Request",
        "doctype": "SHARED FOLDER REQUEST",
        "enabled": True,
        "create_roles": ["Employee"],
        "view_roles": [
            "Employee", "MANAGER", "IT MANAGER",
            "System Manager", "Tech INFRA"
        ],
        "workflow_field": "workflow_state",
        "approval_roles": [
            "MANAGER", "IT MANAGER", "Tech INFRA"
        ],
        "assignment_fields": {
            "MANAGER": "reporting_manager_user",
            "IT MANAGER": "it_manager_user",
            "Tech INFRA": "implementer_user"
        }
    },

    "vpn_access": {
        "title": "VPN Access Request",
        "doctype": "VPN ACCESS REQUEST",
        "enabled": True,
        "create_roles": ["Employee"],
        "view_roles": [
            "Employee", "MANAGER", "IT MANAGER",
            "System Manager", "Tech INFRA"
        ],
        "workflow_field": "workflow_state",
        "approval_roles": [
            "MANAGER", "IT MANAGER"
        ],
        "assignment_fields": {
            "MANAGER": "reporting_manager_user",
            "IT MANAGER": "it_manager_user"
        }
    }
}


def get_enabled_services():
    return {
        key: service
        for key, service in SERVICES.items()
        if service.get("enabled")
    }
