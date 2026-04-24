create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  title text not null,
  description text,
  resource_url text,
  created_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  submission_text text,
  submission_url text,
  status text not null default 'submitted' check (status in ('submitted', 'returned')),
  submitted_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);
