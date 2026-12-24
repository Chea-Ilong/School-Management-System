export interface QuizQuestionRow {
  id: string;
  bank_question_id?: string | null;
  prompt: string;
  question_type: 'multiple_choice' | 'essay';
  options: string[];
  correct_option?: number | null;
  expected_answer?: string | null;
  points: number;
  sort_order: number;
}

// The API strips the answers before a student sees a question.
export type StudentQuizQuestionRow = Omit<QuizQuestionRow, 'correct_option' | 'expected_answer'>;

export interface QuizRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  questions: QuizQuestionRow[];
  available_from: string | null;
  due_date: string | null;
  time_limit_minutes: number | null;
  attempt_limit: number;
  created_by: string | null;
  created_at: string;
}

export type StudentQuizRow = Omit<QuizRow, 'questions'> & { questions: StudentQuizQuestionRow[] };

export interface QuizAttemptAnswerRow {
  question_id: string;
  question_type?: 'multiple_choice' | 'essay';
  selected_option?: number | null;
  response_text?: string | null;
  auto_score?: number;
  manual_score?: number;
  review_comment?: string | null;
}

export type StudentQuizAttemptAnswerRow = Omit<QuizAttemptAnswerRow, 'question_type'>;

export interface QuizAttemptRow {
  id: string;
  quiz_id: string;
  student_id: string;
  attempt_number: number;
  answers: QuizAttemptAnswerRow[];
  status: 'submitted' | 'needs_grading' | 'graded';
  auto_score: number;
  manual_score: number;
  score: number;
  max_score: number;
  feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
  submitted_at: string;
}

export type StudentQuizAttemptRow = Omit<QuizAttemptRow, 'answers'> & { answers: StudentQuizAttemptAnswerRow[] };

export interface QuizBankQuestionRow {
  id: string;
  class_subject_id: string | null;
  prompt: string;
  question_type: 'multiple_choice' | 'essay';
  options: string[];
  default_points: number;
  created_at: string;
}

export type QuizCreatePayload = Omit<Partial<QuizRow>, 'questions'> & { questions?: Partial<QuizQuestionRow>[] };

export interface QuizBankQuestionPayload {
  class_subject_id?: string | null;
  prompt: string;
  question_type: 'multiple_choice' | 'essay';
  options?: string[];
  correct_option?: number | null;
  expected_answer?: string | null;
  default_points?: number;
}

export interface QuizReviewPayload {
  reviews: { question_id: string; manual_score: number; review_comment?: string | null }[];
  feedback?: string | null;
}

export interface ChildQuiz {
  id: string;
  title: string;
  available_from?: string;
  due_date?: string | null;
  time_limit_minutes?: number;
}
