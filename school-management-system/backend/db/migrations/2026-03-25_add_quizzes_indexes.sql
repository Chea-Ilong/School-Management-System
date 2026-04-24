create index if not exists idx_quizzes_class_subject_id
  on quizzes (class_subject_id);

create index if not exists idx_quizzes_created_by
  on quizzes (created_by);

create index if not exists idx_quiz_attempts_quiz_id
  on quiz_attempts (quiz_id);

create index if not exists idx_quiz_attempts_student_id
  on quiz_attempts (student_id);

create index if not exists idx_quiz_attempts_submitted_at
  on quiz_attempts (submitted_at desc);
