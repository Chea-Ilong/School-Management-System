export interface StudentRow {
  id: string;
  user_id: string;
  student_code: string;
  date_of_birth: string | null;
  gender: string | null;
  phone: string | null;
  address: string | null;
}

// What a teacher's class list needs.
export type StudentSummaryRow = Pick<StudentRow, 'id' | 'user_id' | 'student_code'>;
