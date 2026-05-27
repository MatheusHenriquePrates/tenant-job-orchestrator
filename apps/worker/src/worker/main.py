"""Worker entrypoint.

Two ways to wake the worker up:
  1. Redis pubsub channel "jobs:new" — instant, but optional.
  2. Polling on WORKER_POLL_INTERVAL_MS — always-on fallback.

If Redis is unavailable the worker only polls. The job queue lives in PostgreSQL,
so Redis being down never loses a job.
"""

from __future__ import annotations

import logging
import signal
import sys
import threading
import time

import redis

from .config import Config
from .db import connect
from .handlers import ALL_HANDLERS
from .queue import claim_next, mark_failed, mark_succeeded

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
log = logging.getLogger("worker")

_shutdown = threading.Event()


def _signal_handler(signum, _frame):
    log.info("received signal %s, shutting down", signum)
    _shutdown.set()


def _redis_wakeup_loop(redis_url: str, wakeup: threading.Event) -> None:
    """Subscribe to 'jobs:new' and set wakeup on each message. Best-effort."""
    try:
        r = redis.from_url(redis_url, socket_keepalive=True)
        pubsub = r.pubsub(ignore_subscribe_messages=True)
        pubsub.subscribe("jobs:new")
        log.info("redis pubsub subscribed to jobs:new")
        for _msg in pubsub.listen():
            if _shutdown.is_set():
                return
            wakeup.set()
    except Exception as e:
        log.warning("redis pubsub unavailable, falling back to polling only: %s", e)


def run_one(config: Config, handlers: dict) -> bool:
    """Claim and run a single job. Returns True if a job was processed."""
    conn = connect(config.database_url)
    try:
        job = claim_next(conn)
        if job is None:
            return False

        log.info("claimed job id=%s kind=%s tenant=%s", job.id, job.kind, job.tenant_id)
        handler = handlers.get(job.kind)
        if handler is None:
            mark_failed(
                conn,
                job.id,
                f"no handler registered for kind={job.kind!r}",
                attempts=job.max_attempts,  # don't retry — handler is missing, not transient
                max_attempts=job.max_attempts,
            )
            return True

        try:
            result = handler(job.payload)
            mark_succeeded(conn, job.id, result)
            log.info("job id=%s succeeded", job.id)
        except Exception as e:
            log.exception("job id=%s failed", job.id)
            mark_failed(conn, job.id, str(e), job.attempts, job.max_attempts)
        return True
    finally:
        conn.close()


def main() -> int:
    config = Config.from_env()

    # Filter ALL_HANDLERS by WORKER_HANDLERS env var.
    missing = [h for h in config.handlers if h not in ALL_HANDLERS]
    if missing:
        log.error("unknown handler(s) in WORKER_HANDLERS: %s", missing)
        return 2
    handlers = {h: ALL_HANDLERS[h] for h in config.handlers}
    log.info("worker registered handlers: %s", list(handlers.keys()))

    signal.signal(signal.SIGINT, _signal_handler)
    signal.signal(signal.SIGTERM, _signal_handler)

    # Wakeup signal — pubsub thread sets it, the main loop honors it.
    wakeup = threading.Event()
    t = threading.Thread(target=_redis_wakeup_loop, args=(config.redis_url, wakeup), daemon=True)
    t.start()

    poll_seconds = max(0.05, config.poll_interval_ms / 1000.0)

    while not _shutdown.is_set():
        try:
            had_job = run_one(config, handlers)
        except Exception:
            log.exception("loop iteration failed")
            time.sleep(poll_seconds)
            continue

        if had_job:
            # Drain greedily — don't sleep if there might be more jobs ready.
            continue

        # No job — wait for either wakeup or poll timeout.
        wakeup.wait(timeout=poll_seconds)
        wakeup.clear()

    log.info("worker exited cleanly")
    return 0


if __name__ == "__main__":
    sys.exit(main())
