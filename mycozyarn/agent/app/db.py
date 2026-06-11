"""Async MySQL connection for sql_query tool."""

from __future__ import annotations

import aiomysql

from app.config import settings
from app.log_util import get_logger

logger = get_logger("cozyarn.agent.db")

_pool: aiomysql.Pool | None = None


async def get_pool() -> aiomysql.Pool:
    global _pool
    if _pool is not None and not _pool.closed:
        return _pool

    logger.info(
        "DB_CONNECT host=%s port=%s db=%s user=%s",
        settings.db_host, settings.db_port, settings.db_name, settings.db_user,
    )
    _pool = await aiomysql.create_pool(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        db=settings.db_name,
        charset="utf8mb4",
        autocommit=False,
        minsize=1,
        maxsize=3,
        connect_timeout=settings.db_timeout,
    )
    return _pool


async def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        await _pool.wait_closed()
        _pool = None
