"""Registry of available handlers, keyed by job kind."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from . import echo, process_ticket

Handler = Callable[[dict[str, Any]], dict[str, Any] | None]

# All handlers the worker is *capable* of running. The set actually registered
# at boot is filtered by WORKER_HANDLERS env var (see worker.main).
ALL_HANDLERS: dict[str, Handler] = {
    "echo": echo.handle,
    "process_ticket": process_ticket.handle,
}
