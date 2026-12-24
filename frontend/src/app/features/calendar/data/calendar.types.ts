export interface TimetableEntryRow {
  id: string;
  class_subject_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  period_label: string | null;
}

export interface CalendarEventRow {
  id: string;
  title: string;
  description: string | null;
  event_type: 'class' | 'exam' | 'meeting' | 'holiday' | 'deadline' | 'activity';
  starts_at: string;
  ends_at: string;
  location: string | null;
  class_id: string | null;
  target_role: 'admin' | 'teacher' | 'student' | 'parent' | null;
  created_by: string | null;
}

// Teachers and students are not told who created an event.
export type VisibleCalendarEventRow = Omit<CalendarEventRow, 'created_by'>;

export interface ChildTimetableEntry {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string;
}

export interface ChildCalendarEvent {
  id: string;
  title: string;
  description?: string;
  event_type?: string;
  starts_at: string;
  ends_at: string;
}
