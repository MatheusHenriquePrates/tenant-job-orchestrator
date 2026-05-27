-- demo.sql
-- One demo tenant + one platform_admin user. Password is bcrypt of "demo-password".
-- The hash below is bcrypt cost 10 — fine for a local dev seed, regenerate for any real use.

INSERT INTO tenants (id, slug, name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'demo', 'Demo Tenant');

-- bcrypt('demo-password', 10)
INSERT INTO users (id, email, password_hash, name, role) VALUES
  ('00000000-0000-0000-0000-000000000010',
   'owner@demo.local',
   '$2b$10$dTlQMYv5t5RMwGKOzzMm/uQN5SnFIJiOeAkA3F7dUh2eB8I0AKoCK',
   'Demo Owner',
   'platform_admin');

INSERT INTO user_tenants (user_id, tenant_id) VALUES
  ('00000000-0000-0000-0000-000000000010',
   '00000000-0000-0000-0000-000000000001');

INSERT INTO tickets (tenant_id, title, body, status, created_by) VALUES
  ('00000000-0000-0000-0000-000000000001',
   'Welcome to the demo',
   'This is a seeded ticket. Open it in the UI, click "Process" and you will see a job get queued and consumed by the worker.',
   'open',
   '00000000-0000-0000-0000-000000000010');
