"""process_ticket — example domain handler.

Picks up a ticket by id, marks it 'in_progress' for a moment, then 'resolved'.
Real handlers would do something useful here (call an API, run a parser,
send a notification, ...). This exists so the template runs end-to-end
out of the box.
"""

from __future__ import annotations

import os
import time
from typing import Any

import psycopg
from psycopg.rows import dict_row


def handle(payload: dict[str, Any]) -> dict[str, Any]:
    ticket_id = payload.get("ticket_id")
    if not ticket_id:
        raise ValueError("process_ticket requires payload.ticket_id")

    database_url = os.environ["DATABASE_URL"]
    with psycopg.connect(database_url, row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE tickets SET status = 'in_progress', updated_at = NOW() WHERE id = %s "
                "RETURNING id, status",
                (ticket_id,),
            )
            if cur.fetchone() is None:
                raise ValueError(f"ticket {ticket_id} not found")

        # Simulate some work. Replace with whatever your real handler does.
        time.sleep(0.5)

        with conn.cursor() as cur:
            cur.execute(
                "UPDATE tickets SET status = 'resolved', updated_at = NOW() WHERE id = %s "
                "RETURNING id, status",
                (ticket_id,),
            )
            row = cur.fetchone()

        conn.commit()

    return {"ticket_id": ticket_id, "new_status": row["status"]}
