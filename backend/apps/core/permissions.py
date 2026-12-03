from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    """Allow access only to users with the admin role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, 'is_admin_role', False)
        )


class IsOwner(permissions.BasePermission):
    """Object-level permission to only allow owners of an object to access or edit it."""

    def has_object_permission(self, request, view, obj):
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'owner'):
            return obj.owner == request.user
        return False
