-- 0001_init.sql
-- Tenants, users, role enum, user/tenant membership.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE user_role AS ENUM (
  'platform_admin',     -- sees and edits everything across all tenants
  'platform_operator',  -- sees everything, limited write
  'tenant_admin',       -- admin within a single tenant
  'tenant_operator'     -- operator within a single tenant
);

CREATE TABLE tenants (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug       TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          user_role NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- N:N — a user can belong to multiple tenants (only meaningful for tenant_* roles;
-- platform_* roles see everything regardless of this table).
CREATE TABLE user_tenants (
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, tenant_id)
);
