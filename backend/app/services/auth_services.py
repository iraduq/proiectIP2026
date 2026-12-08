from sqlalchemy.ext.asyncio import AsyncSession
from app.api.schemas.auth import Token
from app.api.schemas.users import (
    LoginSchema,
    PasswordChangeSchema,
    UserCreate,
    UserResponse,
    UserUpdateSchema,
)
from app.db.models import User, UserRole
from app.exceptions.exceptions import (
    AppException,
    InvalidCredentialsError,
    PasswordValidationError,
    UnauthorizedAccessError,
    UserEmailAlreadyExistsError,
)
from app.repositories.auth_repository import auth_repository
from app.utils.security import create_access_token, get_password_hash, is_password_strong, verify_password


def _to_user_response(user: User, fallback_role: UserRole = UserRole.STUDENT) -> UserResponse:
    permissions = [p.cod for p in user.role_rel.permissions] if user.role_rel else []
    resolved_role = UserRole(user.role_rel.nume) if user.role_rel else fallback_role
    return UserResponse(
        id_utilizator=user.id_utilizator,
        nume=user.nume,
        email=user.email,
        rol=resolved_role,
        numar_matricol=user.numar_matricol,
        id_angajat=user.id_angajat,
        facultate_id=user.facultate_id,
        facultate_nume=user.faculty.nume if user.faculty else None,
        facultate_cod=user.faculty.cod if user.faculty else None,
        is_active=user.este_activ,
        permissions=permissions,
        created_at=user.creat_la,
    )


class AuthService:
    async def register(self, db: AsyncSession, data: UserCreate) -> UserResponse:
        # Rolul vine de la client: pe ruta publică se poate crea doar cont de student.
        if data.rol != UserRole.STUDENT:
            raise UnauthorizedAccessError("Înregistrarea publică permite doar conturi de student.")

        if not is_password_strong(data.password):
            raise PasswordValidationError()

        existing_user = await auth_repository.get_by_email(db, data.email)
        if existing_user:
            raise UserEmailAlreadyExistsError(data.email)

        hashed_pw = get_password_hash(data.password)
        user = await auth_repository.create(db, data, hashed_pw)
        return _to_user_response(user, fallback_role=data.rol)

    async def login(self, db: AsyncSession, data: LoginSchema) -> Token:
        user = await auth_repository.get_by_email(db, data.email)
        if not user or not verify_password(data.password, user.parola_hash):
            raise InvalidCredentialsError()

        if not user.este_activ:
            raise UnauthorizedAccessError("Contul tău a fost dezactivat. Contactează administratorul.")

        permissions = [p.cod for p in user.role_rel.permissions] if user.role_rel else []
        role_name = user.role_rel.nume if user.role_rel else UserRole.STUDENT.value

        token_payload = {
            "sub": str(user.id_utilizator),
            "email": user.email,
            "role": role_name,
            "permissions": permissions,
        }
        access_token = create_access_token(token_payload)
        return Token(access_token=access_token)

    async def update_profile(self, db: AsyncSession, actor: User, data: UserUpdateSchema) -> UserResponse:
        parts = actor.nume.split(" ", 1)
        current_first = parts[0] if parts else ""
        current_last = parts[1] if len(parts) > 1 else ""

        new_first = data.first_name if data.first_name is not None else current_first
        new_last = data.last_name if data.last_name is not None else current_last

        changed = False
        if data.first_name is not None or data.last_name is not None:
            full_name = f"{new_first} {new_last}".strip()
            if len(full_name) < 3:
                raise AppException("Numele complet trebuie să conțină cel puțin 3 caractere.", 400, "invalid_name")
            actor.nume = full_name
            changed = True

        if data.new_password is not None:
            if not data.current_password or not verify_password(data.current_password, actor.parola_hash):
                raise AppException("Parola curentă este incorectă.", 401, "invalid_current_password")
            if not is_password_strong(data.new_password):
                raise PasswordValidationError()
            if verify_password(data.new_password, actor.parola_hash):
                raise AppException(
                    "Parola nouă trebuie să fie diferită de parola curentă.",
                    400,
                    "password_reuse_not_allowed",
                )
            actor.parola_hash = get_password_hash(data.new_password)
            changed = True

        if not changed:
            raise AppException("Nu a fost trimis niciun câmp de actualizat.", 400, "empty_update")

        await db.commit()
        await db.refresh(actor)
        return _to_user_response(actor)

    async def change_password(self, db: AsyncSession, actor: User, data: PasswordChangeSchema) -> dict[str, str]:
        if not verify_password(data.current_password, actor.parola_hash):
            raise AppException("Parola curentă este incorectă.", 401, "invalid_current_password")
        if not is_password_strong(data.new_password):
            raise PasswordValidationError()
        if verify_password(data.new_password, actor.parola_hash):
            raise AppException(
                "Parola nouă trebuie să fie diferită de parola curentă.",
                400,
                "password_reuse_not_allowed",
            )
        actor.parola_hash = get_password_hash(data.new_password)
        await db.commit()
        return {"message": "Parola a fost actualizată cu succes."}


auth_service = AuthService()
