"""echo — trivial handler that returns its payload. Useful for smoke tests."""

from __future__ import annotations

from typing import Any


def handle(payload: dict[str, Any]) -> dict[str, Any]:
    return {"echoed": payload}
