create index if not exists idx_materials_class_subject_id
  on materials (class_subject_id);

create index if not exists idx_materials_created_by
  on materials (created_by);

create index if not exists idx_submissions_assignment_id
  on submissions (assignment_id);

create index if not exists idx_submissions_student_id
  on submissions (student_id);

create index if not exists idx_submissions_status
  on submissions (status);

create index if not exists idx_submissions_submitted_at
  on submissions (submitted_at desc);
