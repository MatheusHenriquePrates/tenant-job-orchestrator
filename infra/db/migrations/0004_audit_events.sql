-- 0004_audit_events.sql
-- Append-only audit log. Every interesting state change writes a row here.

CREATE TABLE audit_events (
  id          BIGSERIAL PRIMARY KEY,
  tenant_id   UUID REFERENCES tenants(id) ON DELETE CASCADE,
  actor_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_kind  TEXT NOT NULL CHECK (actor_kind IN ('user', 'worker', 'system')),
  event_type  TEXT NOT NULL,
  target_kind TEXT,
  target_id   TEXT,
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX audit_events_tenant_id_created_at_idx ON audit_events (tenant_id, created_at DESC);
CREATE INDEX audit_events_event_type_idx ON audit_events (event_type);
