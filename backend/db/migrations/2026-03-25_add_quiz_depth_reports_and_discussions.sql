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
  created_at timestamptz not null default now()
);

alter table quiz_bank_questions drop constraint if exists quiz_bank_questions_question_type_check;
alter table quiz_bank_questions
  add constraint quiz_bank_questions_question_type_check
  check ((question_type = 'multiple_choice' and jsonb_array_length(options) >= 2 and correct_option is not null) or (question_type = 'essay'));

alter table quizzes add column if not exists attempt_limit integer;
update quizzes set attempt_limit = 1 where attempt_limit is null;
alter table quizzes alter column attempt_limit set default 1;
alter table quizzes alter column attempt_limit set not null;
alter table quizzes drop constraint if exists quizzes_attempt_limit_check;
alter table quizzes add constraint quizzes_attempt_limit_check check (attempt_limit between 1 and 20);

alter table quiz_attempts add column if not exists attempt_number integer;
update quiz_attempts set attempt_number = 1 where attempt_number is null;
alter table quiz_attempts alter column attempt_number set default 1;
alter table quiz_attempts alter column attempt_number set not null;
alter table quiz_attempts add column if not exists status text;
update quiz_attempts set status = 'submitted' where status is null;
alter table quiz_attempts alter column status set default 'submitted';
alter table quiz_attempts alter column status set not null;
alter table quiz_attempts drop constraint if exists quiz_attempts_status_check;
alter table quiz_attempts add constraint quiz_attempts_status_check check (status in ('submitted', 'needs_grading', 'graded'));
alter table quiz_attempts add column if not exists auto_score numeric(7,2);
update quiz_attempts set auto_score = coalesce(score, 0) where auto_score is null;
alter table quiz_attempts alter column auto_score set default 0;
alter table quiz_attempts alter column auto_score set not null;
alter table quiz_attempts add column if not exists manual_score numeric(7,2);
update quiz_attempts set manual_score = coalesce(manual_score, 0) where manual_score is null;
alter table quiz_attempts alter column manual_score set default 0;
alter table quiz_attempts alter column manual_score set not null;
alter table quiz_attempts add column if not exists feedback text;
alter table quiz_attempts add column if not exists graded_by uuid references teachers(id) on delete set null;
alter table quiz_attempts add column if not exists graded_at timestamptz;
alter table quiz_attempts add column if not exists started_at timestamptz;
update quiz_attempts set started_at = coalesce(started_at, submitted_at, now()) where started_at is null;
alter table quiz_attempts alter column started_at set default now();
alter table quiz_attempts alter column started_at set not null;
alter table quiz_attempts drop constraint if exists quiz_attempts_quiz_id_student_id_key;
alter table quiz_attempts drop constraint if exists quiz_attempts_quiz_id_student_id_attempt_number_key;
alter table quiz_attempts add constraint quiz_attempts_quiz_id_student_id_attempt_number_key unique (quiz_id, student_id, attempt_number);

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

create index if not exists idx_quiz_bank_questions_teacher_id
  on quiz_bank_questions (teacher_id);

create index if not exists idx_quiz_bank_questions_class_subject_id
  on quiz_bank_questions (class_subject_id);

create index if not exists idx_quizzes_attempt_limit
  on quizzes (attempt_limit);

create index if not exists idx_quiz_attempts_quiz_student_attempt
  on quiz_attempts (quiz_id, student_id, attempt_number);

create index if not exists idx_quiz_attempts_status
  on quiz_attempts (status);

create index if not exists idx_quiz_attempts_graded_by
  on quiz_attempts (graded_by);

create index if not exists idx_report_cards_student_id
  on report_cards (student_id);

create index if not exists idx_report_cards_class_id
  on report_cards (class_id);

create index if not exists idx_report_cards_term_year
  on report_cards (term_label, academic_year);

create index if not exists idx_report_cards_status
  on report_cards (status);

create index if not exists idx_report_card_entries_report_card_id
  on report_card_entries (report_card_id);

create index if not exists idx_report_card_entries_class_subject_id
  on report_card_entries (class_subject_id);

create index if not exists idx_discussion_threads_class_subject_id
  on discussion_threads (class_subject_id);

create index if not exists idx_discussion_threads_created_by_user_id
  on discussion_threads (created_by_user_id);

create index if not exists idx_discussion_messages_thread_id
  on discussion_messages (thread_id);

create index if not exists idx_discussion_messages_created_by_user_id
  on discussion_messages (created_by_user_id);

