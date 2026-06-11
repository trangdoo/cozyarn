"""Azure AI Foundry / OpenAI-compatible chat completions."""

from __future__ import annotations

import json
import time
from collections.abc import AsyncIterator
from typing import Any

import httpx

from app.config import settings
from app.log_util import get_logger, preview

logger = get_logger("cozyarn.agent.azure")


class AzureChatClient:
    def __init__(self) -> None:
        if not settings.azure_endpoint or not settings.azure_api_key:
            raise RuntimeError("Thiếu AZURE_ENDPOINT hoặc AZURE_API_KEY trong agent/.env")

        self.url = (
            f"{settings.azure_endpoint}/openai/deployments/"
            f"{settings.azure_deployment}/chat/completions"
            f"?api-version={settings.azure_api_version}"
        )
        self.headers = {
            "api-key": settings.azure_api_key,
            "Content-Type": "application/json",
        }

    async def chat(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "messages": messages,
            "temperature": 0.4,
            "max_tokens": 2048,
        }
        if tools:
            payload["tools"] = tools
            payload["tool_choice"] = "auto"

        logger.info(
            "AZURE_REQUEST messages=%d tools=%d deployment=%s",
            len(messages),
            len(tools or []),
            settings.azure_deployment,
        )

        started = time.perf_counter()
        async with httpx.AsyncClient(timeout=90.0) as client:
            res = await client.post(self.url, headers=self.headers, json=payload)
            ms = round((time.perf_counter() - started) * 1000, 1)
            if res.status_code >= 400:
                logger.error(
                    "AZURE_RESPONSE status=%s duration_ms=%s body=%s",
                    res.status_code,
                    ms,
                    preview(res.text, 300),
                )
                raise RuntimeError(f"Azure API {res.status_code}: {res.text[:500]}")
            data = res.json()

        choice = (data.get("choices") or [{}])[0]
        message = choice.get("message") or {}
        tool_calls = message.get("tool_calls") or []
        content = message.get("content") or ""
        logger.info(
            "AZURE_RESPONSE status=200 duration_ms=%s tool_calls=%d content=%s",
            ms,
            len(tool_calls),
            preview(content),
        )
        return {
            "content": message.get("content"),
            "tool_calls": tool_calls,
        }

    async def chat_stream(
        self,
        messages: list[dict[str, Any]],
    ) -> AsyncIterator[str]:
        payload: dict[str, Any] = {
            "messages": messages,
            "temperature": 0.4,
            "max_tokens": 2048,
            "stream": True,
        }

        async with httpx.AsyncClient(timeout=90.0) as client:
            async with client.stream(
                "POST", self.url, headers=self.headers, json=payload
            ) as res:
                if res.status_code >= 400:
                    body = await res.aread()
                    raise RuntimeError(f"Azure API {res.status_code}: {body[:500]!r}")

                async for line in res.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    raw = line[6:].strip()
                    if raw == "[DONE]":
                        break
                    try:
                        chunk = json.loads(raw)
                    except json.JSONDecodeError:
                        continue
                    choices = chunk.get("choices") or []
                    if not choices:
                        continue
                    delta = choices[0].get("delta") or {}
                    text = delta.get("content")
                    if text:
                        yield text


def parse_tool_args(raw: str | None) -> dict[str, Any]:
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {}
