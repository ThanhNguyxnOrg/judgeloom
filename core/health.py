from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from django.core.cache import cache
from django.db import connection
from django.http import JsonResponse
from ninja import Router

if TYPE_CHECKING:
    from django.http import HttpRequest

logger = logging.getLogger(__name__)

router = Router(tags=["health"])


@router.get("/live")
def live(request: HttpRequest) -> dict[str, object]:
    _ = request
    return {"status": "ok", "service": "judgeloom", "check": "live"}


@router.get("/ready")
def ready(request: HttpRequest) -> dict[str, object] | JsonResponse:
    _ = request
    dependencies: dict[str, str] = {"database": "ok", "cache": "ok"}

    try:
        connection.ensure_connection()
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        logger.exception("Readiness database check failed")
        dependencies["database"] = "error"

    try:
        cache.get("__judgeloom_health_probe__")
    except Exception:
        logger.exception("Readiness cache check failed")
        dependencies["cache"] = "error"

    if "error" in dependencies.values():
        return JsonResponse(
            {
                "status": "error",
                "service": "judgeloom",
                "check": "ready",
                "dependencies": dependencies,
            },
            status=503,
        )

    return {
        "status": "ok",
        "service": "judgeloom",
        "check": "ready",
        "dependencies": dependencies,
    }
