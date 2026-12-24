create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  asset_type text not null check (asset_type in ('laptop', 'book', 'equipment', 'other')),
  serial_number text unique,
  description text,
  status text not null default 'available' check (status in ('available', 'assigned', 'maintenance', 'lost', 'retired')),
  purchase_date date,
  created_at timestamptz not null default now()
);

create table if not exists asset_assignments (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  assigned_date timestamptz not null default now(),
  due_date timestamptz,
  return_date timestamptz,
  status text not null default 'active' check (status in ('active', 'returned', 'overdue')),
  condition_on_checkout text,
  condition_on_return text,
  assigned_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
