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
