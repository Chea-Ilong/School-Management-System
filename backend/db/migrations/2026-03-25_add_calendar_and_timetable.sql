create table if not exists timetable_entries (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 1 and 7),
  start_time time not null,
  end_time time not null,
  room text,
  period_label text,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  unique (class_subject_id, day_of_week, start_time, end_time)
);

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_type text not null check (event_type in ('class', 'exam', 'meeting', 'holiday', 'deadline', 'activity')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  class_id uuid null references classes(id) on delete set null,
  target_role text null check (target_role in ('admin', 'teacher', 'student')),
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index if not exists idx_timetable_entries_class_subject_id
  on timetable_entries (class_subject_id);

create index if not exists idx_timetable_entries_day_and_start
  on timetable_entries (day_of_week, start_time);

create index if not exists idx_calendar_events_class_id
  on calendar_events (class_id);

create index if not exists idx_calendar_events_target_role
  on calendar_events (target_role);

create index if not exists idx_calendar_events_starts_at
  on calendar_events (starts_at);
