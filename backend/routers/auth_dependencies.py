"""FastAPI dependencies that identify the signed-in person from the Authorization header."""

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from database.models import UserAccount, UserRole
from services.auth import auth_service

_bearer = HTTPBearer(auto_error=False)


async def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> UserAccount:
    user = await auth_service.user_for_token(credentials.credentials) if credentials else None
    if user is None:
        raise HTTPException(
            status_code=401, detail="Sign in to continue.", headers={"WWW-Authenticate": "Bearer"}
        )
    return user


def require_roles(*roles: UserRole):
    """A dependency that only lets people with one of the given roles through."""

    async def check(user: UserAccount = Depends(current_user)) -> UserAccount:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Your role does not allow this action.")
        return user

    return check
