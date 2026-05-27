"""Read env vars once, expose as a frozen dataclass."""

from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Config:
    database_url: str
    redis_url: str
    handlers: tuple[str, ...]
    poll_interval_ms: int
    max_concurrency: int

    @classmethod
    def from_env(cls) -> Config:
        return cls(
            database_url=os.environ["DATABASE_URL"],
            redis_url=os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
            handlers=tuple(
                h.strip()
                for h in os.environ.get("WORKER_HANDLERS", "echo").split(",")
                if h.strip()
            ),
            poll_interval_ms=int(os.environ.get("WORKER_POLL_INTERVAL_MS", "1000")),
            max_concurrency=int(os.environ.get("WORKER_MAX_CONCURRENCY", "4")),
        )
