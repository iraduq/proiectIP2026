from typing import Optional
from app.db.models import User
from app.exceptions.academic_exceptions import InactiveEntityAccessDeniedError
from app.exceptions.exceptions import UnauthorizedAccessError
from app.utils.roles import PermissionCode


def user_permission_codes(user: User) -> set[str]:
    if not user.role_rel:
        return set()
    return {permission.cod for permission in user.role_rel.permissions}


def user_has_permission(user: User, permission: PermissionCode) -> bool:
    return permission.value in user_permission_codes(user)


def is_structure_admin(user: User) -> bool:
    return user_has_permission(user, PermissionCode.STRUCTURE_MANAGE)


def is_student(user: User) -> bool:
    return user.role_rel.nume == "STUDENT" if user.role_rel else False


def resolve_active_filter(actor: User, requested: Optional[bool], entity_label: str) -> Optional[bool]:
    if is_structure_admin(actor):
        return requested
    if requested is False:
        raise InactiveEntityAccessDeniedError(entity_label)
    return True


def ensure_room_custody(actor: User, room, action: str = "această acțiune") -> None:
    """Permite acțiunea doar administratorului sau responsabilului sălii respective."""
    if is_structure_admin(actor):
        return
    if room is not None and room.responsabil_id == actor.id_utilizator:
        return
    raise UnauthorizedAccessError(
        f"Doar responsabilul de laborator al sălii sau un administrator poate efectua {action}."
    )
