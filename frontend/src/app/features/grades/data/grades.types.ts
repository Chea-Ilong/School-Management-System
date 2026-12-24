export interface GradeRow {
  id: string;
  assignment_id: string;
  student_id: string;
  score: number;
  feedback: string | null;
  graded_by: string | null;
}

export type StudentGradeRow = Omit<GradeRow, 'graded_by'>;

export interface ChildGrade {
  id: string;
  assignment_id: string;
  score: number;
  feedback?: string;
  assignments?: {
    title: string;
  };
}
