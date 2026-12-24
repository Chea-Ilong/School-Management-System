-- Announcements and calendar events can be aimed at parents, who read them through the
-- parent portal. The API already accepted the value; the constraints rejected it.
alter table announcements drop constraint if exists announcements_target_role_check;
alter table announcements add constraint announcements_target_role_check
  check (target_role in ('admin', 'teacher', 'student', 'parent'));

alter table calendar_events drop constraint if exists calendar_events_target_role_check;
alter table calendar_events add constraint calendar_events_target_role_check
  check (target_role in ('admin', 'teacher', 'student', 'parent'));
