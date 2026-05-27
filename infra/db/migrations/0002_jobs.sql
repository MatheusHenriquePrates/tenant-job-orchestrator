-- 0002_jobs.sql
-- Job queue table. Status lifecycle: queued -> running -> succeeded | failed | paused.

CREATE TYPE job_status AS ENUM (
  'queued',
  'running',
  'succeeded',
  'failed',
  'paused'
);

CREATE TABLE jobs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  status      job_status NOT NULL DEFAULT 'queued',
  result      JSONB,
  error       TEXT,
  attempts    INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at   TIMESTAMPTZ,
  finished_at  TIMESTAMPTZ
);

-- Index used by the worker's claim query:
--   SELECT ... FROM jobs WHERE status = 'queued' ORDER BY created_at FOR UPDATE SKIP LOCKED
CREATE INDEX jobs_status_created_at_idx ON jobs (status, created_at) WHERE status = 'queued';

-- Index for tenant-scoped dashboards
CREATE INDEX jobs_tenant_id_status_idx ON jobs (tenant_id, status);
