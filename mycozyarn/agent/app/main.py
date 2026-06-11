from __future__ import annotations

import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.agent_service import AgentOrchestrator
from app.config import settings
from app.log_util import get_logger, preview
from app.logging_config import setup_logging

logger = get_logger("cozyarn.agent.http")
orchestrator = AgentOrchestrator()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    setup_logging()
    logger.info("FastAPI agent ready deployment=%s laravel=%s", settings.azure_deployment, settings.laravel_base_url)
    yield
    from app.db import close_pool
    await close_pool()


app = FastAPI(title="CozyYarn Agent", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_http_requests(request: Request, call_next):
    if request.url.path == "/health":
        return await call_next(request)

    started = time.perf_counter()
    logger.info("REQUEST %s %s", request.method, request.url.path)
    response = await call_next(request)
    ms = round((time.perf_counter() - started) * 1000, 1)
    logger.info("RESPONSE %s %s status=%s duration_ms=%s", request.method, request.url.path, response.status_code, ms)
    return response


class HistoryItem(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    role: str = Field(default="guest", pattern="^(guest|user|admin)$")
    message: str = Field(min_length=1, max_length=4000)
    history: list[HistoryItem] = Field(default_factory=list)
    user_id: int | None = None
    user_name: str | None = None
    app_url: str | None = None


class ChatResponse(BaseModel):
    ok: bool = True
    reply: str
    tools_used: list[str] = []


def _chat_kwargs(req: ChatRequest) -> dict:
    return {
        "message": req.message.strip(),
        "role": req.role,
        "history": [h.model_dump() for h in req.history],
        "user_id": req.user_id,
        "user_name": req.user_name,
        "app_url": req.app_url,
    }


def _log_chat_request(endpoint: str, req: ChatRequest) -> None:
    logger.info(
        "CHAT_REQUEST endpoint=%s role=%s user_id=%s user_name=%s history_len=%d message=%s",
        endpoint,
        req.role,
        req.user_id,
        req.user_name or "-",
        len(req.history),
        preview(req.message),
    )


@app.get("/health")
async def health():
    return {
        "ok": True,
        "deployment": settings.azure_deployment,
        "laravel": settings.laravel_base_url,
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    _log_chat_request("/chat", req)
    try:
        result = await orchestrator.chat(**_chat_kwargs(req))
        logger.info(
            "CHAT_RESPONSE endpoint=/chat tools=%s reply=%s",
            result.get("tools_used") or [],
            preview(result.get("reply") or ""),
        )
        return ChatResponse(reply=result["reply"], tools_used=result.get("tools_used", []))
    except RuntimeError as e:
        logger.error("CHAT_ERROR endpoint=/chat error=%s", e)
        raise HTTPException(status_code=502, detail=str(e)) from e
    except Exception as e:
        logger.exception("CHAT_ERROR endpoint=/chat")
        raise HTTPException(status_code=500, detail=str(e)) from e


@app.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    _log_chat_request("/chat/stream", req)

    async def generate():
        try:
            async for chunk in orchestrator.chat_stream(**_chat_kwargs(req)):
                yield chunk
        except RuntimeError as e:
            logger.error("CHAT_STREAM_ERROR error=%s", e)
            from app.sse import sse_event
            yield sse_event("error", {"message": str(e)})
        except Exception as e:
            logger.exception("CHAT_STREAM_ERROR")
            from app.sse import sse_event
            yield sse_event("error", {"message": str(e)})

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
