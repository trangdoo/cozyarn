from __future__ import annotations

import asyncio
import json
import re
from collections.abc import AsyncIterator
from typing import Any

from app.azure_client import AzureChatClient, parse_tool_args
from app.config import settings
from app.log_util import get_logger, preview, safe_args
from app.sql_executor import execute_sql
from app.sse import sse_event
from app.tool_caller import execute_tool

logger = get_logger("cozyarn.agent.orchestrator")

TOOL_STATUS: dict[str, str] = {
    "search_products": "Đang tìm sản phẩm phù hợp trong shop…",
    "search_policies": "Đang tra cứu chính sách & hướng dẫn…",
    "search_faq": "Đang tìm trong FAQ…",
    "search_blog": "Đang tìm bài blog liên quan…",
    "list_my_orders": "Đang lấy danh sách đơn hàng của bạn…",
    "lookup_my_profile": "Đang lấy thông tin tài khoản…",
    "list_my_notifications": "Đang lấy thông báo của bạn…",
    "lookup_order": "Đang tra cứu thông tin đơn hàng…",
    "lookup_user": "Đang tra cứu thông tin khách hàng…",
    "create_product": "Đang thêm sản phẩm vào cửa hàng…",
    "delete_product": "Đang xóa sản phẩm…",
    "sql_query": "Đang truy vấn cơ sở dữ liệu…",
}

SQL_TOOL_NAME = "sql_query"


def load_system_prompt(role: str) -> str:
    fname = {
        "admin": "system-admin.md",
        "guest": "system-guest.md",
    }.get(role, "system-user.md")
    path = settings.prompts_dir / fname
    if path.is_file():
        return path.read_text(encoding="utf-8")
    return "Bạn là trợ lý CozyYarn."


def load_openai_tools(role: str) -> list[dict[str, Any]]:
    manifest_path = settings.tools_manifest
    if not manifest_path.is_file():
        return []
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    tools: list[dict[str, Any]] = []
    for t in data.get("tools", []):
        roles = t.get("roles") or []
        if t.get("admin_only") and role != "admin":
            continue
        if roles and role not in roles:
            continue
        tools.append(
            {
                "type": "function",
                "function": {
                    "name": t["name"],
                    "description": t.get("description", ""),
                    "parameters": t.get("parameters", {"type": "object", "properties": {}}),
                },
            }
        )
    return tools


def _build_system(role: str, user_name: str | None, user_id: int | None, app_url: str | None) -> str:
    system = load_system_prompt(role)
    base = (app_url or settings.laravel_base_url).rstrip("/")
    system += (
        f"\n\nWebsite shop: {base}. Khi gợi ý link sản phẩm, dùng đường dẫn tương đối "
        f"(vd. `/shop/len-soi/abc`) hoặc URL đầy đủ bắt đầu bằng {base} — không dùng example.com."
    )
    if role == "admin" and user_name:
        system += f"\n\nAdmin đang đăng nhập: {user_name}."
    elif role == "user" and user_name:
        system += f"\n\nKhách hàng: {user_name} (user_id={user_id})."
    elif role == "guest":
        system += "\n\nKhách chưa đăng nhập — không tra cứu đơn hàng được."
    return system


def _chunk_for_stream(text: str) -> list[str]:
    """Chia câu trả lời thành chunk nhỏ để stream mượt khi không dùng Azure stream."""
    parts = re.split(r"(\s+)", text)
    chunks: list[str] = []
    buf = ""
    for part in parts:
        buf += part
        if len(buf) >= 12 or part.endswith(("\n", ".", "!", "?", "…")):
            chunks.append(buf)
            buf = ""
    if buf:
        chunks.append(buf)
    return chunks or [text]


async def _execute_sql_tool(
    args: dict[str, Any],
    role: str,
    user_id: int | None,
) -> str:
    sql = (args.get("sql") or "").strip()
    confirmed = bool(args.get("confirmed", False))
    result = await execute_sql(sql, role, user_id, confirmed)
    return json.dumps(result, ensure_ascii=False, default=str)


class AgentOrchestrator:
    def __init__(self) -> None:
        self.llm = AzureChatClient()

    async def _wait_with_pings(self, coro):
        """Yield ping SSE while waiting; final yield is the coroutine result."""
        task = asyncio.create_task(coro)
        while not task.done():
            done, _ = await asyncio.wait({task}, timeout=8.0)
            if not done:
                yield sse_event("ping", {"keepalive": True})
        exc = task.exception()
        if exc is not None:
            raise exc
        yield task.result()

    def _build_messages(
        self,
        message: str,
        role: str,
        history: list[dict[str, str]],
        user_name: str | None,
        user_id: int | None,
        app_url: str | None,
    ) -> list[dict[str, Any]]:
        system = _build_system(role, user_name, user_id, app_url)
        messages: list[dict[str, Any]] = [{"role": "system", "content": system}]
        for h in history[-settings.max_history * 2 :]:
            messages.append({"role": h["role"], "content": h["content"]})
        messages.append({"role": "user", "content": message})
        return messages

    async def chat(
        self,
        message: str,
        role: str,
        history: list[dict[str, str]],
        user_id: int | None = None,
        user_name: str | None = None,
        app_url: str | None = None,
    ) -> dict[str, Any]:
        reply = ""
        tools_used: list[str] = []
        async for event in self.chat_stream(
            message, role, history, user_id, user_name, app_url
        ):
            if event.startswith("event: done"):
                line = next((l for l in event.split("\n") if l.startswith("data: ")), "")
                if line:
                    data = json.loads(line[6:])
                    reply = data.get("reply") or reply
                    tools_used = data.get("tools_used") or tools_used
        return {"reply": reply, "tools_used": tools_used}

    async def chat_stream(
        self,
        message: str,
        role: str,
        history: list[dict[str, str]],
        user_id: int | None = None,
        user_name: str | None = None,
        app_url: str | None = None,
    ) -> AsyncIterator[str]:
        logger.info(
            "STREAM_START role=%s user_id=%s message=%s history_len=%d",
            role,
            user_id,
            preview(message),
            len(history),
        )
        yield sse_event("status", {
            "step": "warming",
            "text": "Đang khởi động CozyYarn Assistant…",
        })
        await asyncio.sleep(0.35)

        yield sse_event("status", {
            "step": "reading",
            "text": "Đang đọc câu hỏi của bạn…",
        })
        await asyncio.sleep(0.25)

        messages = self._build_messages(message, role, history, user_name, user_id, app_url)
        tools = load_openai_tools(role)
        tools_used: list[str] = []

        for round_idx in range(settings.max_tool_rounds):
            yield sse_event("status", {
                "step": "thinking",
                "text": "Đang suy nghĩ" + ("…" if round_idx == 0 else " và tổng hợp thông tin…"),
            })

            response = None
            async for item in self._wait_with_pings(
                self.llm.chat(messages, tools if tools else None)
            ):
                if isinstance(item, str):
                    yield item
                else:
                    response = item
            tool_calls = (response or {}).get("tool_calls") or []

            if not tool_calls:
                content = ((response or {}).get("content") or "").strip()
                if not content:
                    content = "Xin lỗi, mình chưa tạo được câu trả lời. Thử hỏi lại hoặc gõ help."

                yield sse_event("status", {
                    "step": "writing",
                    "text": "Đang soạn câu trả lời…",
                })

                for chunk in _chunk_for_stream(content):
                    yield sse_event("token", {"text": chunk})
                    await asyncio.sleep(0.018)

                yield sse_event("done", {"reply": content, "tools_used": tools_used})
                logger.info(
                    "STREAM_DONE role=%s tools=%s reply=%s",
                    role,
                    tools_used,
                    preview(content),
                )
                return

            messages.append({
                "role": "assistant",
                "content": (response or {}).get("content"),
                "tool_calls": tool_calls,
            })

            for call in tool_calls:
                fn = call.get("function") or {}
                name = fn.get("name") or ""
                args = parse_tool_args(fn.get("arguments"))
                tools_used.append(name)
                logger.info(
                    "TOOL_CALL role=%s tool=%s args=%s",
                    role,
                    name,
                    safe_args(args),
                )
                yield sse_event("status", {
                    "step": "tool",
                    "tool": name,
                    "text": TOOL_STATUS.get(name, f"Đang thực hiện {name}…"),
                })
                result = None
                if name == SQL_TOOL_NAME:
                    async for item in self._wait_with_pings(
                        _execute_sql_tool(args, role, user_id)
                    ):
                        if isinstance(item, str):
                            yield item
                        else:
                            result = item
                else:
                    async for item in self._wait_with_pings(
                        execute_tool(name, args, role, user_id, user_name)
                    ):
                        if isinstance(item, str):
                            yield item
                        else:
                            result = item
                messages.append({
                    "role": "tool",
                    "tool_call_id": call.get("id") or name,
                    "content": result or "",
                })

        fallback = "Đã xử lý nhiều bước — vui lòng hỏi tiếp nếu cần chi tiết hơn."
        for chunk in _chunk_for_stream(fallback):
            yield sse_event("token", {"text": chunk})
            await asyncio.sleep(0.02)
        yield sse_event("done", {"reply": fallback, "tools_used": tools_used})
        logger.info(
            "STREAM_DONE role=%s tools=%s reply=%s (fallback)",
            role,
            tools_used,
            preview(fallback),
        )
