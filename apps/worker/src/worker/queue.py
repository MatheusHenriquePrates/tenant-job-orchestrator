"""Job claiming, success, and failure helpers.

The claim query uses SELECT ... FOR UPDATE SKIP LOCKED. This is the trick
that makes many parallel workers safe with a plain PostgreSQL table — each
worker grabs a row no other worker can see, and rows it can't lock are
skipped instead of blocking.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any

import psycopg

from .db import transaction


@dataclass
class Job:
    id: str
    tenant_id: str
    kind: str
    payload: dict[str, Any]
    attempts: int
    max_attempts: int


def claim_next(conn: psycopg.Connection) -> Job | None:
    """Atomically claim the oldest queued job. Returns None if the queue is empty."""
    with transaction(conn) as cur:
        cur.execute(
            """
            SELECT id, tenant_id, kind, payload, attempts, max_attempts
            FROM jobs
            WHERE status = 'queued'
            ORDER BY created_at
            FOR UPDATE SKIP LOCKED
            LIMIT 1
            """
        )
        row = cur.fetchone()
        if row is None:
            return None
        cur.execute(
            """
            UPDATE jobs
            SET status = 'running',
                started_at = NOW(),
                attempts = attempts + 1
            WHERE id = %s
            """,
            (row["id"],),
        )
        return Job(
            id=str(row["id"]),
            tenant_id=str(row["tenant_id"]),
            kind=row["kind"],
            payload=row["payload"] or {},
            attempts=row["attempts"] + 1,
            max_attempts=row["max_attempts"],
        )


def mark_succeeded(conn: psycopg.Connection, job_id: str, result: dict | None) -> None:
    with transaction(conn) as cur:
        cur.execute(
            """
            UPDATE jobs
            SET status = 'succeeded',
                result = %s,
                finished_at = NOW()
            WHERE id = %s
            """,
            (json.dumps(result) if result is not None else None, job_id),
        )


def mark_failed(
    conn: psycopg.Connection, job_id: str, error: str, attempts: int, max_attempts: int
) -> None:
    """Mark the job failed; retry if we still have attempts left."""
    new_status = "queued" if attempts < max_attempts else "failed"
    with transaction(conn) as cur:
        cur.execute(
            """
            UPDATE jobs
            SET status = %s,
                error  = %s,
                finished_at = CASE WHEN %s = 'failed' THEN NOW() ELSE finished_at END
            WHERE id = %s
            """,
            (new_status, error, new_status, job_id),
        )
