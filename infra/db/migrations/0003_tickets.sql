-- 0003_tickets.sql
-- Example domain. Tickets are owned by a tenant and progress through statuses.
-- Replace or delete this when you wire up your real domain.

CREATE TYPE ticket_status AS ENUM (
  'open',
  'in_progress',
  'resolved',
  'closed'
);

CREATE TABLE tickets (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id  UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  body       TEXT,
  status     ticket_status NOT NULL DEFAULT 'open',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX tickets_tenant_id_status_idx ON tickets (tenant_id, status);
CREATE INDEX tickets_tenant_id_created_at_idx ON tickets (tenant_id, created_at DESC);
