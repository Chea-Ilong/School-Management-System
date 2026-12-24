-- Add student targeting and doctor note support for leave requests
alter table leave_requests
  add column if not exists student_id uuid references students(id) on delete cascade,
  add column if not exists doctor_note_url text;

-- Allow excused attendance status
alter table attendance drop constraint if exists attendance_status_check;
alter table attendance
  add constraint attendance_status_check
  check (status in ('present', 'absent', 'late', 'excused'));