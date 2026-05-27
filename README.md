# tenant-job-orchestrator

A minimal, opinionated template for a **multi-tenant job orchestrator**: a Next.js admin web app + a Python worker, both pointing at the same PostgreSQL database, with Redis as the job queue.

The template is deliberately small — about 50 source files — and ships with one example domain (a generic ticketing system) so you can see the moving parts working end-to-end. Replace or extend the domain with whatever your application needs.

## What's in the box

```
tenant-job-orchestrator/
├── apps/
│   ├── web/               Next.js 16 + Drizzle + Auth.js v5
│   │   ├── src/
│   │   │   ├── app/        Multi-tenant admin UI (tenants, tickets, jobs)
│   │   │   ├── lib/        DB, schema, redis, queue helpers
│   │   │   └── auth.*      Credentials login + role-scoped session
│   │   └── scripts/        seed-user, enqueue-job
│   └── worker/             Python 3.12 — long-running queue consumer
│       └── src/worker/
│           ├── main.py     Poll loop, dispatch by job kind
│           ├── queue.py    Claim, ack, fail (atomic with row-level lock)
│           └── handlers/   One handler per kind (echo, process_ticket)
└── infra/
    ├── docker-compose.dev.yml   PostgreSQL + Redis for local dev
    └── db/
        ├── migrations/     4 SQL files, applied in order
        └── seeds/          One demo tenant + one admin user
```

## Architecture in 60 seconds

```
        ┌─────────────────────────┐         ┌─────────────────────────┐
        │  Next.js web (apps/web) │         │ Python worker           │
        │                         │         │ (apps/worker)           │
        │  - Auth.js credentials  │         │                         │
        │  - Tenant-scoped pages  │         │  - Polls jobs WHERE     │
        │  - Server actions       │         │    status = 'queued'    │
        │    enqueue jobs         │         │  - SELECT ... FOR       │
        │                         │         │    UPDATE SKIP LOCKED   │
        │       │                 │         │  - Dispatches by kind   │
        └───────┼─────────────────┘         │  - Updates status       │
                │                           └────────┬────────────────┘
                │  INSERT INTO jobs                  │  UPDATE jobs
                │                                    │
                ▼                                    ▼
        ┌──────────────────────────────────────────────┐
        │             PostgreSQL                       │
        │  tenants, users, user_tenants                │
        │  tickets   (example domain)                  │
        │  jobs      (queued / running / done / fail)  │
        └──────────────────────────────────────────────┘
                │
                │  (optional) pubsub for wakeup
                ▼
        ┌──────────────────────────────────────────────┐
        │             Redis                            │
        │  Pub channel: jobs:new   (wakes worker)      │
        └──────────────────────────────────────────────┘
```

PostgreSQL is the source of truth. Redis is *only* used as a wakeup pubsub channel — if Redis is down, the worker falls back to polling. This means you never lose a job to a Redis restart and you don't need persistent Redis configuration.

## Why this template exists

I built variants of this stack three times before standardizing. The patterns that keep coming back:

- **One Postgres, two apps.** A web admin and a worker, sharing tables — no microservices, no message broker as source of truth.
- **Multi-tenant from row zero.** Every row that belongs to a tenant carries `tenant_id`. RLS is optional; scoping is done in the query layer (see `src/lib/scope.ts`).
- **Jobs are rows, not messages.** A `jobs` table with `status` + `result` + `error`. Inserting a row enqueues; updating status is the whole lifecycle. `SELECT ... FOR UPDATE SKIP LOCKED` gives you safe parallel workers with zero infrastructure.
- **Handlers are plain functions.** The worker's `handlers/` directory has one file per job kind. Adding a new kind = add a file + register it. No DAGs, no abstract "task graph" frameworks.

## Quick start

Prerequisites: Node 22+, Python 3.12+, Docker (for Postgres + Redis), pnpm.

```bash
# 1. Spin up Postgres + Redis
cd infra
docker compose -f docker-compose.dev.yml up -d
cd ..

# 2. Apply migrations + seed demo data
bash infra/db/apply-migrations.sh

# 3. Web
cd apps/web
cp ../../.env.example .env.local
# fill NEXTAUTH_SECRET (openssl rand -base64 32)
pnpm install
pnpm dev                 # http://localhost:3000

# 4. Worker (separate terminal)
cd apps/worker
python -m venv .venv && source .venv/bin/activate
pip install -e .
cp ../../.env.example .env
python -m worker.main
```

Login at `http://localhost:3000/login` with the seeded credentials (printed by `apply-migrations.sh`). Create a ticket from the UI — a `process_ticket` job is enqueued — the worker picks it up — the ticket moves to `resolved`.

## Extending it

To add a new job kind:

1. Add a handler at `apps/worker/src/worker/handlers/<kind>.py` that defines a single `handle(payload: dict) -> dict | None` function.
2. Register it in `apps/worker/src/worker/handlers/__init__.py`.
3. Enqueue from anywhere with `INSERT INTO jobs (tenant_id, kind, payload) VALUES (?, '<kind>', '{...}')`.

To add a new domain (replacing the example ticketing system):

1. Add a migration in `infra/db/migrations/` for your tables.
2. Add Drizzle table definitions in `apps/web/src/lib/schema.ts`.
3. Add pages under `apps/web/src/app/(app)/<your-domain>/`.
4. Add handlers if your domain has async work.

## What this template is NOT

- **Not a SaaS billing / metering system.** Just multi-tenancy and a job queue.
- **Not a workflow engine.** No DAGs, no retries-with-backoff out of the box (add it if you need it).
- **Not a production-ready boilerplate.** It's a template — you'll want to add: structured logging, rate limiting, RLS policies, observability, your own auth provider, etc.
- **Not opinionated about your domain.** The `tickets` table is an example. Delete it.

## License

MIT. See [LICENSE](LICENSE).
