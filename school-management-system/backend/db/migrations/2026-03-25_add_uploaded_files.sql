create table if not exists uploaded_files (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('material', 'submission')),
  entity_id uuid not null,
  bucket_name text not null,
  storage_path text unique not null,
  original_name text not null,
  mime_type text,
  file_size bigint,
  uploaded_by_user_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
