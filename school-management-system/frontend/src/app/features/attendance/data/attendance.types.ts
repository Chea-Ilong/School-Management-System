export interface AttendanceRow {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  marked_by: string | null;
}

export type StudentAttendanceRow = Omit<AttendanceRow, 'marked_by'>;

export interface ChildAttendance {
  id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  class_id: string;
}
