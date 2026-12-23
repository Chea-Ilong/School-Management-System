export interface ReportCardEntryRow {
  id: string;
  report_card_id: string;
  class_subject_id: string;
  coursework_average: number | null;
  quiz_average: number | null;
  overall_score: number;
  letter_grade: string | null;
  remarks: string | null;
}

export interface ReportCardRow {
  id: string;
  student_id: string;
  class_id: string;
  term_label: string;
  academic_year: string;
  status: 'draft' | 'published';
  overall_average: number;
  attendance_rate: number | null;
  teacher_comment: string | null;
  admin_comment: string | null;
  generated_by: string | null;
  published_at: string | null;
  entries: ReportCardEntryRow[];
}

export type ReportCardSummaryRow = Omit<ReportCardRow, 'generated_by' | 'published_at'>;

export interface ReportCardGeneratePayload {
  student_id: string;
  class_id: string;
  term_label: string;
  academic_year: string;
  teacher_comment?: string | null;
  admin_comment?: string | null;
}

export interface ChildReportCard {
  id: string;
  term_label: string;
  academic_year: string;
  overall_average: number;
  status: string;
  teacher_comment?: string;
}
