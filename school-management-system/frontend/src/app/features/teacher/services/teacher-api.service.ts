import { Injectable, inject } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

const TTL_SHORT = 10_000;
const TTL_MEDIUM = 20_000;
const TTL_LONG = 30_000;

export interface MeResponse {
  authUser: { id: string; email?: string };
  appUser: { id: string; role: 'admin' | 'teacher' | 'student' };
  profile: { id: string; user_id: string } | null;
}

export interface ClassSubjectRow {
  id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
}

export interface ClassRow {
  id: string;
  class_name: string;
  grade_level: string | null;
  section: string | null;
  academic_year: string;
}

export interface SubjectRow {
  id: string;
  subject_name: string;
  subject_code: string;
}

export interface StudentRow {
  id: string;
  user_id: string;
  student_code: string;
}

export interface AttendanceRow {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  marked_by: string | null;
}

export interface AssignmentRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  created_by: string | null;
}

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

export interface QuizAttemptAnswerRow {
  question_id: string;
  question_type?: 'multiple_choice' | 'essay';
  selected_option?: number | null;
  response_text?: string | null;
  auto_score?: number;
  manual_score?: number;
  review_comment?: string | null;
}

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

export interface QuizBankQuestionRow {
  id: string;
  class_subject_id: string | null;
  prompt: string;
  question_type: 'multiple_choice' | 'essay';
  options: string[];
  default_points: number;
  created_at: string;
}

export interface MaterialRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  resource_url: string | null;
  created_by: string | null;
  files?: UploadedFileRow[];
}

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

export interface UploadedFileRow {
  id: string;
  entity_type: 'material' | 'submission';
  entity_id: string;
  original_name: string;
  mime_type: string | null;
  file_size: number | null;
  signed_url: string | null;
}

export interface GradeRow {
  id: string;
  assignment_id: string;
  student_id: string;
  score: number;
  feedback: string | null;
  graded_by: string | null;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  target_role: 'admin' | 'teacher' | 'student' | null;
}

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
  target_role: 'admin' | 'teacher' | 'student' | null;
}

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
  entries: ReportCardEntryRow[];
}

export interface DiscussionMessageRow {
  id: string;
  thread_id: string;
  message: string;
  created_by_user_id: string;
  created_by_role: 'admin' | 'teacher' | 'student';
  created_at: string;
}

export interface DiscussionThreadRow {
  id: string;
  class_subject_id: string;
  title: string;
  body: string | null;
  created_by_user_id: string;
  created_by_role: 'admin' | 'teacher' | 'student';
  locked: boolean;
  created_at: string;
  messages?: DiscussionMessageRow[];
}

@Injectable({ providedIn: 'root' })
export class TeacherApiService {
  private readonly api = inject(ApiService);

  me(): Promise<MeResponse> {
    return this.unwrap<MeResponse>(this.api.get('/auth/me', { cacheKey: 'auth:me', cacheTtlMs: TTL_SHORT }));
  }

  listClassSubjects(teacherId: string): Promise<ClassSubjectRow[]> {
    return this.unwrap<ClassSubjectRow[]>(
      this.api.get(`/class-subjects?teacher_id=${teacherId}`, { cacheKey: `teacher:class-subjects:${teacherId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  listClasses(): Promise<ClassRow[]> {
    return this.unwrap<ClassRow[]>(this.api.get('/classes', { cacheKey: 'teacher:classes', cacheTtlMs: TTL_MEDIUM }));
  }

  listSubjects(): Promise<SubjectRow[]> {
    return this.unwrap<SubjectRow[]>(this.api.get('/subjects', { cacheKey: 'teacher:subjects', cacheTtlMs: TTL_LONG }));
  }

  listStudents(): Promise<StudentRow[]> {
    return this.unwrap<StudentRow[]>(this.api.get('/students', { cacheKey: 'teacher:students', cacheTtlMs: TTL_SHORT }));
  }

  listAttendance(teacherId: string): Promise<AttendanceRow[]> {
    return this.unwrap<AttendanceRow[]>(
      this.api.get(`/attendance?marked_by=${teacherId}`, { cacheKey: `teacher:attendance:${teacherId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  createAttendance(payload: Partial<AttendanceRow>): Promise<AttendanceRow> {
    return this.unwrap<AttendanceRow>(this.api.post('/attendance', payload));
  }

  listAssignments(teacherId: string): Promise<AssignmentRow[]> {
    return this.unwrap<AssignmentRow[]>(
      this.api.get(`/assignments?created_by=${teacherId}`, { cacheKey: `teacher:assignments:${teacherId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  createAssignment(payload: Partial<AssignmentRow>): Promise<AssignmentRow> {
    return this.unwrap<AssignmentRow>(this.api.post('/assignments', payload));
  }

  listQuizBankQuestions(): Promise<QuizBankQuestionRow[]> {
    return this.unwrap<QuizBankQuestionRow[]>(this.api.get('/quiz-bank', { cacheKey: 'teacher:quiz-bank', cacheTtlMs: TTL_SHORT }));
  }

  createQuizBankQuestion(payload: {
    class_subject_id?: string | null;
    prompt: string;
    question_type: 'multiple_choice' | 'essay';
    options?: string[];
    correct_option?: number | null;
    expected_answer?: string | null;
    default_points?: number;
  }): Promise<QuizBankQuestionRow> {
    return this.unwrap<QuizBankQuestionRow>(this.api.post('/quiz-bank', payload));
  }

  listQuizzes(): Promise<QuizRow[]> {
    return this.unwrap<QuizRow[]>(this.api.get('/quizzes', { cacheKey: 'teacher:quizzes', cacheTtlMs: TTL_SHORT }));
  }

  createQuiz(payload: Omit<Partial<QuizRow>, 'questions'> & { questions?: Partial<QuizQuestionRow>[] }): Promise<QuizRow> {
    return this.unwrap<QuizRow>(this.api.post('/quizzes', payload));
  }

  listQuizAttempts(): Promise<QuizAttemptRow[]> {
    return this.unwrap<QuizAttemptRow[]>(this.api.get('/quiz-attempts', { cacheKey: 'teacher:quiz-attempts', cacheTtlMs: TTL_SHORT }));
  }

  reviewQuizAttempt(id: string, payload: { reviews: { question_id: string; manual_score: number; review_comment?: string | null }[]; feedback?: string | null }): Promise<QuizAttemptRow> {
    return this.unwrap<QuizAttemptRow>(this.api.put(`/quiz-attempts/${id}/review`, payload));
  }

  listMaterials(teacherId: string): Promise<MaterialRow[]> {
    return this.unwrap<MaterialRow[]>(
      this.api.get(`/materials?created_by=${teacherId}`, { cacheKey: `teacher:materials:${teacherId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  createMaterial(payload: FormData | Partial<MaterialRow>): Promise<MaterialRow> {
    return this.unwrap<MaterialRow>(this.api.post('/materials', payload));
  }

  listSubmissions(): Promise<SubmissionRow[]> {
    return this.unwrap<SubmissionRow[]>(this.api.get('/submissions', { cacheKey: 'teacher:submissions', cacheTtlMs: TTL_SHORT }));
  }

  listGrades(teacherId: string): Promise<GradeRow[]> {
    return this.unwrap<GradeRow[]>(
      this.api.get(`/grades?graded_by=${teacherId}`, { cacheKey: `teacher:grades:${teacherId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  createGrade(payload: Partial<GradeRow>): Promise<GradeRow> {
    return this.unwrap<GradeRow>(this.api.post('/grades', payload));
  }

  listAnnouncements(): Promise<AnnouncementRow[]> {
    return this.unwrap<AnnouncementRow[]>(this.api.get('/announcements', { cacheKey: 'teacher:announcements', cacheTtlMs: TTL_SHORT }));
  }

  listTimetable(): Promise<TimetableEntryRow[]> {
    return this.unwrap<TimetableEntryRow[]>(this.api.get('/timetable', { cacheKey: 'teacher:timetable', cacheTtlMs: TTL_SHORT }));
  }

  listCalendarEvents(): Promise<CalendarEventRow[]> {
    return this.unwrap<CalendarEventRow[]>(
      this.api.get('/calendar-events', { cacheKey: 'teacher:calendar-events', cacheTtlMs: TTL_SHORT })
    );
  }

  listReportCards(): Promise<ReportCardRow[]> {
    return this.unwrap<ReportCardRow[]>(this.api.get('/report-cards', { cacheKey: 'teacher:report-cards', cacheTtlMs: TTL_SHORT }));
  }

  getTranscript(studentId: string): Promise<ReportCardRow[]> {
    return this.unwrap<ReportCardRow[]>(this.api.get(`/report-cards/transcript/${studentId}`, { cacheKey: `teacher:transcript:${studentId}`, cacheTtlMs: TTL_SHORT }));
  }

  listDiscussions(): Promise<DiscussionThreadRow[]> {
    return this.unwrap<DiscussionThreadRow[]>(this.api.get('/discussions', { cacheKey: 'teacher:discussions', cacheTtlMs: TTL_SHORT }));
  }

  getDiscussion(id: string): Promise<DiscussionThreadRow> {
    return this.unwrap<DiscussionThreadRow>(this.api.get(`/discussions/${id}`, { cacheKey: `teacher:discussion:${id}`, cacheTtlMs: TTL_SHORT }));
  }

  createDiscussionThread(payload: Pick<DiscussionThreadRow, 'class_subject_id' | 'title' | 'body'>): Promise<DiscussionThreadRow> {
    return this.unwrap<DiscussionThreadRow>(this.api.post('/discussions', payload));
  }

  createDiscussionMessage(id: string, message: string): Promise<DiscussionMessageRow> {
    return this.unwrap<DiscussionMessageRow>(this.api.post(`/discussions/${id}/messages`, { message }));
  }

  setDiscussionLocked(id: string, locked: boolean): Promise<DiscussionThreadRow> {
    return this.unwrap<DiscussionThreadRow>(this.api.put(`/discussions/${id}/lock`, { locked }));
  }

  private async unwrap<T>(observable: Observable<ApiResponse<T>>): Promise<T> {
    const response = (await firstValueFrom(observable)) as ApiResponse<T>;
    return response.data;
  }
}
