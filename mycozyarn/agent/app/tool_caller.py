"""Gọi Laravel để thực thi tool (DB, quyền user/admin)."""

from __future__ import annotations

import time
from typing import Any

import httpx

from app.config import settings
from app.log_util import get_logger, preview, safe_args

logger = get_logger("cozyarn.agent.tools")


async def execute_tool(
    name: str,
    arguments: dict[str, Any],
    role: str,
    user_id: int | None,
    user_name: str | None,
) -> str:
    url = f"{settings.laravel_base_url}/agent/internal/tools"
    payload = {
        "tool": name,
        "arguments": arguments,
        "role": role,
        "user_id": user_id,
        "user_name": user_name,
    }
    headers = {
        "X-Agent-Secret": settings.internal_secret,
        "Accept": "application/json",
        "Content-Type": "application/json",
    }

    logger.info(
        "TOOL_REQUEST tool=%s role=%s user_id=%s args=%s url=%s",
        name,
        role,
        user_id,
        safe_args(arguments),
        url,
    )

    started = time.perf_counter()
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, json=payload, headers=headers)
        ms = round((time.perf_counter() - started) * 1000, 1)

        if res.status_code >= 400:
            logger.error(
                "TOOL_RESPONSE tool=%s status=%s duration_ms=%s body=%s",
                name,
                res.status_code,
                ms,
                preview(res.text, 200),
            )
            return f"Lỗi tool ({res.status_code}): {res.text[:300]}"

        data = res.json()
        ok = bool(data.get("ok"))
        result_preview = preview(str(data.get("result") or data.get("error") or ""), 200)
        logger.info(
            "TOOL_RESPONSE tool=%s ok=%s status=%s duration_ms=%s result=%s",
            name,
            ok,
            res.status_code,
            ms,
            result_preview,
        )

    if not data.get("ok"):
        return data.get("error") or data.get("result") or "Tool thất bại."
    return str(data.get("result") or "")
