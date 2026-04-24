create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id) on delete set null,
  actor_role text check (actor_role in ('admin', 'teacher', 'student', 'parent')),
  action text not null,
  resource text not null,
  resource_id text,
  path text not null,
  status_code integer not null,
  success boolean not null default true,
  ip_address text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on audit_logs(created_at desc);
create index if not exists idx_audit_logs_actor_user_id on audit_logs(actor_user_id);
create index if not exists idx_audit_logs_resource on audit_logs(resource);
create index if not exists idx_audit_logs_action on audit_logs(action);
