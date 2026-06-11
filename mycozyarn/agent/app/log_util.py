"""Logging helpers — preview text, không log secret."""

from __future__ import annotations

import logging
import re
from typing import Any

LOG_NAME = "cozyarn.agent"


def get_logger(name: str = LOG_NAME) -> logging.Logger:
    return logging.getLogger(name)


def preview(text: str | None, max_len: int = 160) -> str:
    if not text:
        return ""
    one_line = re.sub(r"\s+", " ", str(text)).strip()
    if len(one_line) <= max_len:
        return one_line
    return one_line[: max_len - 1] + "…"


def safe_args(arguments: dict[str, Any] | None) -> dict[str, Any]:
    if not arguments:
        return {}
    out: dict[str, Any] = {}
    for key, val in arguments.items():
        if key.lower() in {"password", "token", "secret", "api_key"}:
            out[key] = "***"
        elif isinstance(val, str) and len(val) > 120:
            out[key] = preview(val, 120)
        else:
            out[key] = val
    return out
