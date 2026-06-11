"""Cấu hình logging cho FastAPI agent — file + console."""

from __future__ import annotations

import logging
import os
import sys
from pathlib import Path

from app.log_util import LOG_NAME

ROOT = Path(__file__).resolve().parent.parent
LOG_DIR = ROOT / "logs"

_CONFIGURED_FLAG = "_cozyarn_agent_configured"


def setup_logging() -> None:
    level_name = os.getenv("AGENT_LOG_LEVEL", "INFO").upper()
    level = getattr(logging, level_name, logging.INFO)
    console_enabled = os.getenv("AGENT_LOG_CONSOLE", "true").lower() in ("1", "true", "yes", "on")

    LOG_DIR.mkdir(exist_ok=True)
    log_file = LOG_DIR / "agent.log"

    formatter = logging.Formatter(
        fmt="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    agent_logger = logging.getLogger(LOG_NAME)
    if getattr(agent_logger, _CONFIGURED_FLAG, False):
        return

    agent_logger.setLevel(level)
    agent_logger.propagate = False
    agent_logger.handlers.clear()

    file_handler = logging.FileHandler(log_file, encoding="utf-8")
    file_handler.setLevel(level)
    file_handler.setFormatter(formatter)
    agent_logger.addHandler(file_handler)

    if console_enabled:
        console_handler = logging.StreamHandler(sys.stderr)
        console_handler.setLevel(level)
        console_handler.setFormatter(formatter)
        agent_logger.addHandler(console_handler)

    setattr(agent_logger, _CONFIGURED_FLAG, True)
    agent_logger.info(
        "Agent logging started level=%s file=%s console=%s",
        level_name,
        log_file,
        console_enabled,
    )
