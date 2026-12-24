import { UploadedFileRow } from '../../../core/models/uploaded-file.model';

export interface AssignmentRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  created_by: string | null;
}

export type StudentAssignmentRow = Omit<AssignmentRow, 'created_by'>;

export interface SubmissionRow {
  id: string;
  assignment_id: string;
  student_id: string;
  submission_text: string | null;
  submission_url: string | null;
  status: 'submitted' | 'returned';
  submitted_at: string;
  files?: UploadedFileRow[];
}

export interface ChildAssignment {
  id: string;
  title: string;
  description?: string;
  due_date?: string;
}
