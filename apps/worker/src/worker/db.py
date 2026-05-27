"""Thin PostgreSQL connection helper."""

from __future__ import annotations

import contextlib
from collections.abc import Iterator

import psycopg
from psycopg.rows import dict_row


def connect(database_url: str) -> psycopg.Connection:
    """Open a single connection with dict_row factory and autocommit off."""
    return psycopg.connect(database_url, row_factory=dict_row, autocommit=False)


@contextlib.contextmanager
def transaction(conn: psycopg.Connection) -> Iterator[psycopg.Cursor]:
    """Yield a cursor inside a transaction. Commit on success, rollback on error."""
    with conn.cursor() as cur:
        try:
            yield cur
            conn.commit()
        except BaseException:
            conn.rollback()
            raise
