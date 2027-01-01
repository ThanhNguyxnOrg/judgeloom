"""
JudgeLoom — Core Permissions
==============================

Reusable permission classes for Django Ninja API endpoints.
These are called by endpoint decorators to guard access.

Classes:
    IsAuthenticated: Requires a logged-in user.
    IsStaff: Requires ``is_staff`` flag.
    IsSuperuser: Requires ``is_superuser`` flag.
    IsObjectOwner: Checks ownership via a configurable field.
    HasProblemAccess: Checks the user can view a specific problem.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from ninja.security import HttpBearer

if TYPE_CHECKING:
    from django.http import HttpRequest

    from apps.accounts.models import User


class JudgeLoomAuth(HttpBearer):
    """JWT bearer token authentication for the API.

    Validates the ``Authorization: Bearer <token>`` header and
    attaches the authenticated user to the request.
    """

    def authenticate(self, request: HttpRequest, token: str) -> User | None:
        """Decode and validate a JWT token.

        Args:
            request: The incoming HTTP request.
            token: The raw bearer token string.

        Returns:
            The authenticated User instance, or None if invalid.
        """
        UserModel = get_user_model()  # noqa: N806 — Django model class

        try:
            payload = jwt.decode(
                token,
                settings.SECRET_KEY,
                algorithms=["HS256"],
            )
        except (jwt.InvalidTokenError, jwt.ExpiredSignatureError):
            return None

        if payload.get("type") not in (None, "access"):
            return None

        # Auth service uses "sub" for user_id. Fallback to "user_id" for old tokens.
        user_id = payload.get("sub") or payload.get("user_id")
        if not user_id:
            return None

        try:
            user_pk = int(user_id)
            token_ver = int(payload.get("ver", 0))
        except (TypeError, ValueError):
            return None

        try:
            user = UserModel.objects.get(pk=user_pk, is_active=True, is_banned=False)
        except UserModel.DoesNotExist:
            return None
        if token_ver != int(getattr(user, "token_version", 0)):
            return None

        return user  # type: ignore[return-value]


_JWT_AUTH = JudgeLoomAuth()


def resolve_request_user(request: HttpRequest) -> Any:
    """Resolve the authenticated principal from Ninja auth, session, or JWT header."""
    auth_user = getattr(request, "auth", None)
    if auth_user is not None and getattr(auth_user, "is_authenticated", False):
        return auth_user

    user = getattr(request, "user", None)
    if user is not None and getattr(user, "is_authenticated", False):
        return user

    headers = getattr(request, "headers", None)
    auth_header = headers.get("Authorization", "") if headers is not None else ""
    scheme, _, token = auth_header.partition(" ")
    if scheme.lower() == "bearer" and token:
        jwt_user = _JWT_AUTH.authenticate(request, token)
        if jwt_user is not None:
            return jwt_user

    return user


class JWTWebSocketAuthMiddleware:
    """ASGI middleware that authenticates WebSocket connections via Authorization: Bearer."""

    def __init__(self, inner: Any) -> None:
        self.inner = inner

    async def __call__(self, scope: dict[str, Any], receive: Any, send: Any) -> Any:
        from channels.db import database_sync_to_async

        user = scope.get("user")
        if user is None or not getattr(user, "is_authenticated", False):
            headers = dict(scope.get("headers") or [])
            raw_auth = headers.get(b"authorization", b"").decode("latin1")
            scheme, _, token = raw_auth.partition(" ")
            if scheme.lower() == "bearer" and token:
                jwt_user = await database_sync_to_async(_JWT_AUTH.authenticate)(None, token)  # type: ignore[arg-type]
                if jwt_user is not None:
                    scope = dict(scope)
                    scope["user"] = jwt_user
        return await self.inner(scope, receive, send)


def is_authenticated(request: HttpRequest) -> bool:
    """Check that the request comes from an authenticated user.

    Args:
        request: The incoming HTTP request.

    Returns:
        True if the user is logged in and active.
    """
    user = resolve_request_user(request)
    return bool(user is not None and getattr(user, "is_authenticated", False) and getattr(user, "is_active", False))


def is_staff(request: HttpRequest) -> bool:
    """Check that the request comes from a staff member.

    Args:
        request: The incoming HTTP request.

    Returns:
        True if the user has the ``is_staff`` flag.
    """
    user = resolve_request_user(request)
    return bool(
        user is not None
        and getattr(user, "is_authenticated", False)
        and getattr(user, "is_active", False)
        and getattr(user, "is_staff", False)
    )


def is_superuser(request: HttpRequest) -> bool:
    """Check that the request comes from a superuser.

    Args:
        request: The incoming HTTP request.

    Returns:
        True if the user has the ``is_superuser`` flag.
    """
    user = resolve_request_user(request)
    return bool(
        user is not None
        and getattr(user, "is_authenticated", False)
        and getattr(user, "is_active", False)
        and getattr(user, "is_superuser", False)
    )


def is_object_owner(request: HttpRequest, obj: Any, owner_field: str = "user") -> bool:
    """Check that the requesting user owns the given object.

    Args:
        request: The incoming HTTP request.
        obj: The model instance to check ownership of.
        owner_field: The attribute name on ``obj`` that references the owner.

    Returns:
        True if the user matches the owner.
    """
    user = resolve_request_user(request)
    if not (user is not None and getattr(user, "is_authenticated", False) and getattr(user, "is_active", False)):
        return False
    owner = getattr(obj, owner_field, None)
    return owner is not None and owner.pk == user.pk
