"""Safe SQL execution with role-based access control."""

from __future__ import annotations

import re
import time
from typing import Any

import aiomysql

from app.db import get_pool
from app.config import settings
from app.log_util import get_logger, preview

logger = get_logger("cozyarn.agent.sql")

# ── Blocked statements (never allowed) ──────────────────────────
BLOCKED_PATTERNS = re.compile(
    r"\b(DROP|ALTER|CREATE|INSERT|TRUNCATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX"
    r"|REPLACE\s+INTO|LOAD_EXTENSION)\b",
    re.IGNORECASE,
)

# DELETE is also blocked — admin uses UPDATE status, not DELETE rows
DELETE_PATTERN = re.compile(r"\bDELETE\s+FROM\b", re.IGNORECASE)

# ── Admin UPDATE whitelist ──────────────────────────────────────
ADMIN_UPDATE_WHITELIST = [
    re.compile(r"^\s*UPDATE\s+users\s+SET\s+status\s*=", re.IGNORECASE),
    re.compile(r"^\s*UPDATE\s+orders\s+SET\s+status\s*=", re.IGNORECASE),
    re.compile(r"^\s*UPDATE\s+orders\s+SET\s+payment_status\s*=", re.IGNORECASE),
    re.compile(r"^\s*UPDATE\s+orders\s+SET\s+cancel_reason\s*=", re.IGNORECASE),
    re.compile(r"^\s*UPDATE\s+products\s+SET\s+status\s*=", re.IGNORECASE),
    re.compile(r"^\s*UPDATE\s+products\s+SET\s+stock_quantity\s*=", re.IGNORECASE),
    re.compile(r"^\s*UPDATE\s+coupons\s+SET\s+active\s*=", re.IGNORECASE),
]

# ── Tables with user_id (user role auto-filter) ────────────────
USER_SCOPED_TABLES = {
    "orders", "order_items", "reviews", "notifications",
    "messages", "chat_threads", "carts", "cart_items",
    "broadcast_deliveries",
}

PUBLIC_TABLES = {
    "products", "categories", "product_images", "coupons",
}

ADMIN_ONLY_TABLES = {
    "users", "transactions", "admin_notifications", "broadcasts",
    "sessions", "cache", "cache_locks", "password_reset_tokens",
}


def _strip_comments(sql: str) -> str:
    sql = re.sub(r"--[^\n]*", "", sql)
    sql = re.sub(r"/\*.*?\*/", "", sql, flags=re.DOTALL)
    return sql.strip()


def _has_multiple_statements(sql: str) -> bool:
    cleaned = re.sub(r"'[^']*'", "", sql)
    cleaned = re.sub(r'"[^"]*"', "", cleaned)
    parts = [p.strip() for p in cleaned.split(";") if p.strip()]
    return len(parts) > 1


def _extract_tables(sql: str) -> set[str]:
    tables: set[str] = set()
    for m in re.finditer(r"\bFROM\s+(\w+)", sql, re.IGNORECASE):
        tables.add(m.group(1).lower())
    for m in re.finditer(r"\bJOIN\s+(\w+)", sql, re.IGNORECASE):
        tables.add(m.group(1).lower())
    for m in re.finditer(r"\bUPDATE\s+(\w+)", sql, re.IGNORECASE):
        tables.add(m.group(1).lower())
    return tables


def _is_select(sql: str) -> bool:
    return bool(re.match(r"^\s*SELECT\b", sql, re.IGNORECASE))


def _is_update(sql: str) -> bool:
    return bool(re.match(r"^\s*UPDATE\b", sql, re.IGNORECASE))


def _inject_limit(sql: str, max_rows: int) -> str:
    if re.search(r"\bLIMIT\s+\d+", sql, re.IGNORECASE):
        return sql
    sql = sql.rstrip().rstrip(";")
    return f"{sql} LIMIT {max_rows}"


def validate_sql(
    sql: str,
    role: str,
    user_id: int | None,
) -> tuple[str | None, str | None]:
    """Validate and optionally rewrite SQL.

    Returns (safe_sql, error). If error is not None, the query is rejected.
    """
    sql = _strip_comments(sql)

    if not sql:
        return None, "SQL rỗng."

    if _has_multiple_statements(sql):
        return None, "Chỉ cho phép 1 câu SQL mỗi lần."

    if BLOCKED_PATTERNS.search(sql):
        return None, "Câu lệnh này không được phép (DROP/ALTER/CREATE/INSERT/TRUNCATE/...)."

    if DELETE_PATTERN.search(sql):
        return None, "DELETE không được phép. Dùng UPDATE status thay vì xoá dữ liệu."

    if re.search(r"\bpassword\b", sql, re.IGNORECASE):
        return None, "Không được phép truy vấn cột password."

    if role == "guest":
        return None, "Khách chưa đăng nhập không thể truy vấn database."

    is_select = _is_select(sql)
    is_update = _is_update(sql)

    if not is_select and not is_update:
        return None, "Chỉ cho phép SELECT và UPDATE (giới hạn)."

    tables = _extract_tables(sql)

    # ── User role ──
    if role == "user":
        if is_update:
            return None, "Bạn không có quyền cập nhật dữ liệu."

        if tables & ADMIN_ONLY_TABLES:
            blocked = tables & ADMIN_ONLY_TABLES
            return None, f"Bạn không có quyền truy vấn bảng: {', '.join(blocked)}."

        needs_scope = tables & USER_SCOPED_TABLES
        if needs_scope and user_id:
            uid = int(user_id)
            has_user_id = bool(re.search(r"\buser_id\b", sql, re.IGNORECASE))

            if not has_user_id:
                scope_table = "orders" if "orders" in needs_scope else next(iter(needs_scope))
                alias_match = re.search(
                    r"\b" + scope_table + r"\s+(?:AS\s+)?(\w+)\b",
                    sql,
                    re.IGNORECASE,
                )
                prefix = alias_match.group(1) if alias_match else scope_table
                clause = f"{prefix}.user_id = {uid}"

                if re.search(r"\bWHERE\b", sql, re.IGNORECASE):
                    sql = re.sub(
                        r"\bWHERE\b",
                        f"WHERE {clause} AND",
                        sql,
                        count=1,
                        flags=re.IGNORECASE,
                    )
                else:
                    sql = sql.rstrip().rstrip(";")
                    sql = f"{sql} WHERE {clause}"
            else:
                sql = re.sub(
                    r"\buser_id\s*=\s*\d+",
                    f"user_id = {uid}",
                    sql,
                    flags=re.IGNORECASE,
                )

        if is_select:
            sql = _inject_limit(sql, settings.sql_max_rows)

        return sql, None

    # ── Admin role ──
    if role == "admin":
        if is_update:
            matched = any(pat.search(sql) for pat in ADMIN_UPDATE_WHITELIST)
            if not matched:
                allowed = [
                    "users.status", "orders.status", "orders.payment_status",
                    "orders.cancel_reason", "products.status",
                    "products.stock_quantity", "coupons.active",
                ]
                return None, (
                    f"UPDATE chỉ được phép trên: {', '.join(allowed)}. "
                    "Các thay đổi khác vui lòng thực hiện trong trang quản trị."
                )
            if not re.search(r"\bWHERE\b", sql, re.IGNORECASE):
                return None, "UPDATE phải có WHERE clause."
            return sql, None

        if is_select:
            sql = _inject_limit(sql, settings.sql_max_rows)

        return sql, None

    return None, f"Role không hợp lệ: {role}"


async def execute_sql(
    sql: str,
    role: str,
    user_id: int | None,
    confirmed: bool = False,
) -> dict[str, Any]:
    """Validate, execute SQL, return structured result."""

    safe_sql, error = validate_sql(sql, role, user_id)
    if error:
        logger.warning("SQL_REJECTED role=%s reason=%s sql=%s", role, error, preview(sql))
        return {"ok": False, "error": error}

    assert safe_sql is not None

    is_update = _is_update(safe_sql)
    if is_update and not confirmed:
        return {
            "ok": False,
            "error": "UPDATE cần confirmed=true. Hãy cho admin xem trước nội dung thay đổi và hỏi xác nhận.",
            "needs_confirmation": True,
            "sql": safe_sql,
        }

    logger.info("SQL_EXECUTE role=%s user_id=%s sql=%s", role, user_id, preview(safe_sql))

    started = time.perf_counter()
    try:
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cursor:
                if is_update:
                    await cursor.execute(safe_sql)
                    await conn.commit()
                    affected = cursor.rowcount
                    ms = round((time.perf_counter() - started) * 1000, 1)
                    logger.info("SQL_RESULT type=UPDATE affected_rows=%d duration_ms=%s", affected, ms)
                    return {
                        "ok": True,
                        "type": "update",
                        "affected_rows": affected,
                        "sql": safe_sql,
                    }
                else:
                    await cursor.execute(safe_sql)
                    rows = await cursor.fetchall()
                    columns = [desc[0] for desc in cursor.description] if cursor.description else []
                    ms = round((time.perf_counter() - started) * 1000, 1)
                    logger.info(
                        "SQL_RESULT type=SELECT rows=%d columns=%d duration_ms=%s",
                        len(rows), len(columns), ms,
                    )
                    return {
                        "ok": True,
                        "type": "select",
                        "columns": columns,
                        "data": list(rows),
                        "row_count": len(rows),
                        "sql": safe_sql,
                    }

    except Exception as exc:
        ms = round((time.perf_counter() - started) * 1000, 1)
        logger.error("SQL_ERROR role=%s duration_ms=%s error=%s", role, ms, str(exc))
        return {"ok": False, "error": f"Lỗi truy vấn: {str(exc)[:200]}"}
