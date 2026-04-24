-- 2026-04-01_add_scale_indexes.sql

create index if not exists idx_conversation_participants_user_id
  on conversation_participants (user_id);

create index if not exists idx_direct_messages_conversation_created_at
  on direct_messages (conversation_id, created_at desc);

create index if not exists idx_direct_messages_sender_created_at
  on direct_messages (sender_id, created_at desc);

create index if not exists idx_invoices_user_created_at
  on invoices (user_id, created_at desc);

create index if not exists idx_invoices_status_due_date
  on invoices (status, due_date);

create index if not exists idx_payments_invoice_id
  on payments (invoice_id);

create index if not exists idx_payments_payment_date
  on payments (payment_date desc);

create index if not exists idx_notifications_user_read_created_at
  on notifications (user_id, is_read, created_at desc);

create index if not exists idx_attendance_class_date_status
  on attendance (class_id, date, status);

create index if not exists idx_grades_student_created_at
  on grades (student_id, created_at desc);

create index if not exists idx_enrollments_class_id
  on enrollments (class_id);

create index if not exists idx_class_subjects_teacher_id
  on class_subjects (teacher_id);
