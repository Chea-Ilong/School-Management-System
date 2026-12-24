create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  title text not null,
  description text,
  questions jsonb not null,
  available_from timestamptz,
  due_date timestamptz,
  time_limit_minutes integer,
  created_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  answers jsonb not null default '[]'::jsonb,
  score numeric(7,2) not null default 0,
  max_score numeric(7,2) not null default 0,
  submitted_at timestamptz not null default now(),
  unique (quiz_id, student_id)
);

