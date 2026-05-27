"""Unit tests for the bundled handlers. Run with: pytest"""

from __future__ import annotations

import pytest

from worker.handlers import echo


def test_echo_handler_returns_payload():
    out = echo.handle({"hello": "world", "n": 42})
    assert out == {"echoed": {"hello": "world", "n": 42}}


def test_echo_handler_with_empty_payload():
    out = echo.handle({})
    assert out == {"echoed": {}}


# process_ticket is integration-tested — it needs a live database.
# Add an integration test under tests/integration/ if you wire one up.
@pytest.mark.skip(reason="needs a live database; add an integration test if you wire one up")
def test_process_ticket_handler():
    pass
