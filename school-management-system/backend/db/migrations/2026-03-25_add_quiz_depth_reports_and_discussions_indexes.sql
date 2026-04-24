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
