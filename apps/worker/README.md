# worker

Long-running Python process that consumes the `jobs` table in PostgreSQL.

```
loop:
  1. block on Redis pubsub "jobs:new" OR poll every WORKER_POLL_INTERVAL_MS, whichever fires first
  2. SELECT ... FROM jobs WHERE status = 'queued' ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1
  3. UPDATE jobs SET status = 'running', started_at = NOW() WHERE id = ...
  4. dispatch to handlers[kind] -> handler.handle(payload)
  5. UPDATE jobs SET status = 'succeeded' | 'failed', result | error, finished_at = NOW()
```

The pubsub channel is optional. With Redis down the worker still drains the queue — it just polls instead of being woken up.

## Adding a handler

```python
# src/worker/handlers/my_kind.py
def handle(payload: dict) -> dict | None:
    # do work
    return {"answer": 42}
```

Register it in `src/worker/handlers/__init__.py`:

```python
from . import my_kind
HANDLERS["my_kind"] = my_kind.handle
```

Set `WORKER_HANDLERS=echo,process_ticket,my_kind` in `.env` so the worker registers it at boot.

## Running

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp ../../.env.example .env
python -m worker.main
```

## Testing

```bash
pytest
```
