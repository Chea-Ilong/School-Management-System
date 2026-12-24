export interface ClassSubjectRow {
  id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
}

// A class subject with its display label, for select boxes.
export interface ClassSubjectOption {
  id: string;
  label: string;
}
