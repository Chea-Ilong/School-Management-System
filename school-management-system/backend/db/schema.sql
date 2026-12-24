create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique not null,
  full_name text not null,
  email text unique not null,
  role text not null check (role in ('admin', 'teacher', 'student', 'parent')),
  created_at timestamptz not null default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  student_code text unique not null,
  date_of_birth date,
  gender text,
  phone text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists teachers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  teacher_code text unique not null,
  specialization text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists parents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  phone text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists student_parents (
  student_id uuid not null references students(id) on delete cascade,
  parent_id uuid not null references parents(id) on delete cascade,
  relationship_type text default 'parent',
  created_at timestamptz not null default now(),
  primary key (student_id, parent_id)
);

create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  grade_level text,
  section text,
  academic_year text not null,
  homeroom_teacher_id uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  subject_name text not null,
  subject_code text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists class_subjects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  teacher_id uuid not null references teachers(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (class_id, subject_id)
);

create table if not exists enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (student_id, class_id)
);

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'absent', 'late', 'excused')),
  marked_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, class_id, date)
);

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  title text not null,
  description text,
  due_date timestamptz,
  created_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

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

create table if not exists quiz_bank_questions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references teachers(id) on delete cascade,
  class_subject_id uuid references class_subjects(id) on delete set null,
  prompt text not null,
  question_type text not null check (question_type in ('multiple_choice', 'essay')),
  options jsonb not null default '[]'::jsonb,
  correct_option integer,
  expected_answer text,
  default_points numeric(7,2) not null default 1,
  created_at timestamptz not null default now(),
  check ((question_type = 'multiple_choice' and jsonb_array_length(options) >= 2 and correct_option is not null) or (question_type = 'essay'))
);

create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  title text not null,
  description text,
  questions jsonb not null,
  available_from timestamptz,
  due_date timestamptz,
  time_limit_minutes integer,
  attempt_limit integer not null default 1 check (attempt_limit between 1 and 20),
  created_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  attempt_number integer not null default 1,
  answers jsonb not null default '[]'::jsonb,
  status text not null default 'submitted' check (status in ('submitted', 'needs_grading', 'graded')),
  auto_score numeric(7,2) not null default 0,
  manual_score numeric(7,2) not null default 0,
  score numeric(7,2) not null default 0,
  max_score numeric(7,2) not null default 0,
  feedback text,
  graded_by uuid references teachers(id) on delete set null,
  graded_at timestamptz,
  started_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  unique (quiz_id, student_id, attempt_number)
);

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
  target_role text null check (target_role in ('admin', 'teacher', 'student', 'parent')),
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);

create table if not exists grades (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  score numeric(5,2) not null,
  feedback text,
  graded_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create table if not exists report_cards (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  term_label text not null,
  academic_year text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  overall_average numeric(7,2) not null default 0,
  attendance_rate numeric(7,2),
  teacher_comment text,
  admin_comment text,
  generated_by uuid references users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (student_id, class_id, term_label, academic_year)
);

create table if not exists report_card_entries (
  id uuid primary key default gen_random_uuid(),
  report_card_id uuid not null references report_cards(id) on delete cascade,
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  coursework_average numeric(7,2),
  quiz_average numeric(7,2),
  overall_score numeric(7,2) not null default 0,
  letter_grade text,
  remarks text,
  created_at timestamptz not null default now(),
  unique (report_card_id, class_subject_id)
);

create table if not exists discussion_threads (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  title text not null,
  body text,
  created_by_user_id uuid not null references users(id) on delete cascade,
  created_by_role text not null check (created_by_role in ('admin', 'teacher', 'student')),
  locked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists discussion_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references discussion_threads(id) on delete cascade,
  message text not null,
  created_by_user_id uuid not null references users(id) on delete cascade,
  created_by_role text not null check (created_by_role in ('admin', 'teacher', 'student')),
  created_at timestamptz not null default now()
);

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  target_role text null check (target_role in ('admin', 'teacher', 'student', 'parent')),
  class_id uuid null references classes(id) on delete set null,
  posted_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  description text,
  amount numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'overdue')),
  due_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount numeric(10,2) not null,
  payment_method text not null check (payment_method in ('card', 'bank_transfer', 'cash', 'stripe', 'paypal')),
  payment_date timestamptz not null default now(),
  status text not null default 'completed' check (status in ('pending', 'completed', 'failed')),
  transaction_id text,
  created_at timestamptz not null default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'direct' check (type in ('direct', 'group')),
  title text,
  created_at timestamptz not null default now()
);

create table if not exists conversation_participants (
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references users(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  student_id uuid references students(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text not null,
  doctor_note_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_comment text,
  reviewed_by uuid references users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null check (type in ('system', 'message', 'billing', 'academic', 'attendance', 'leave')),
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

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
