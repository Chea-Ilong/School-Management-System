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

export interface EnrollmentRow {
  id: string;
  student_id: string;
  class_id: string;
}

export interface ClassRow {
  id: string;
  class_name: string;
  grade_level: string | null;
  section: string | null;
  academic_year: string;
}

export interface AttendanceRow {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
}

export interface AssignmentRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
}

export interface QuizQuestionRow {
  id: string;
  bank_question_id?: string | null;
  prompt: string;
  question_type: 'multiple_choice' | 'essay';
  options: string[];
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

export interface MaterialRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  resource_url: string | null;
  files?: UploadedFileRow[];
}

export interface ClassSubjectRow {
  id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
}

export interface SubjectRow {
  id: string;
  subject_name: string;
  subject_code: string;
}

export interface GradeRow {
  id: string;
  assignment_id: string;
  student_id: string;
  score: number;
  feedback: string | null;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  target_role: 'admin' | 'teacher' | 'student' | null;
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
export class StudentApiService {
  private readonly api = inject(ApiService);

  me(): Promise<MeResponse> {
    return this.unwrap<MeResponse>(this.api.get('/auth/me', { cacheKey: 'auth:me', cacheTtlMs: TTL_SHORT }));
  }

  listEnrollments(): Promise<EnrollmentRow[]> {
    return this.unwrap<EnrollmentRow[]>(this.api.get('/enrollments', { cacheKey: 'student:enrollments', cacheTtlMs: TTL_SHORT }));
  }

  listClasses(): Promise<ClassRow[]> {
    return this.unwrap<ClassRow[]>(this.api.get('/classes', { cacheKey: 'student:classes', cacheTtlMs: TTL_MEDIUM }));
  }

  listAttendance(studentId: string): Promise<AttendanceRow[]> {
    return this.unwrap<AttendanceRow[]>(
      this.api.get(`/students/${studentId}/attendance`, { cacheKey: `student:attendance:${studentId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  listAssignments(): Promise<AssignmentRow[]> {
    return this.unwrap<AssignmentRow[]>(this.api.get('/assignments', { cacheKey: 'student:assignments', cacheTtlMs: TTL_SHORT }));
  }

  listQuizzes(): Promise<QuizRow[]> {
    return this.unwrap<QuizRow[]>(this.api.get('/quizzes', { cacheKey: 'student:quizzes', cacheTtlMs: TTL_SHORT }));
  }

  listQuizAttempts(): Promise<QuizAttemptRow[]> {
    return this.unwrap<QuizAttemptRow[]>(this.api.get('/quiz-attempts', { cacheKey: 'student:quiz-attempts', cacheTtlMs: TTL_SHORT }));
  }

  submitQuizAttempt(quizId: string, answers: QuizAttemptAnswerRow[]): Promise<QuizAttemptRow> {
    return this.unwrap<QuizAttemptRow>(this.api.post(`/quizzes/${quizId}/attempts`, { answers }));
  }

  listMaterials(): Promise<MaterialRow[]> {
    return this.unwrap<MaterialRow[]>(this.api.get('/materials', { cacheKey: 'student:materials', cacheTtlMs: TTL_SHORT }));
  }

  listClassSubjects(): Promise<ClassSubjectRow[]> {
    return this.unwrap<ClassSubjectRow[]>(this.api.get('/class-subjects', { cacheKey: 'student:class-subjects', cacheTtlMs: TTL_MEDIUM }));
  }

  listSubjects(): Promise<SubjectRow[]> {
    return this.unwrap<SubjectRow[]>(this.api.get('/subjects', { cacheKey: 'student:subjects', cacheTtlMs: TTL_LONG }));
  }

  listGrades(studentId: string): Promise<GradeRow[]> {
    return this.unwrap<GradeRow[]>(
      this.api.get(`/students/${studentId}/grades`, { cacheKey: `student:grades:${studentId}`, cacheTtlMs: TTL_SHORT })
    );
  }

  listAnnouncements(): Promise<AnnouncementRow[]> {
    return this.unwrap<AnnouncementRow[]>(this.api.get('/announcements', { cacheKey: 'student:announcements', cacheTtlMs: TTL_SHORT }));
  }

  listSubmissions(): Promise<SubmissionRow[]> {
    return this.unwrap<SubmissionRow[]>(this.api.get('/submissions', { cacheKey: 'student:submissions', cacheTtlMs: TTL_SHORT }));
  }

  saveSubmission(payload: FormData | Pick<SubmissionRow, 'assignment_id' | 'submission_text' | 'submission_url'>): Promise<SubmissionRow> {
    return this.unwrap<SubmissionRow>(this.api.post('/submissions', payload));
  }

  listTimetable(): Promise<TimetableEntryRow[]> {
    return this.unwrap<TimetableEntryRow[]>(this.api.get('/timetable', { cacheKey: 'student:timetable', cacheTtlMs: TTL_SHORT }));
  }

  listCalendarEvents(): Promise<CalendarEventRow[]> {
    return this.unwrap<CalendarEventRow[]>(
      this.api.get('/calendar-events', { cacheKey: 'student:calendar-events', cacheTtlMs: TTL_SHORT })
    );
  }

  listReportCards(): Promise<ReportCardRow[]> {
    return this.unwrap<ReportCardRow[]>(this.api.get('/report-cards', { cacheKey: 'student:report-cards', cacheTtlMs: TTL_SHORT }));
  }

  getTranscript(studentId: string): Promise<ReportCardRow[]> {
    return this.unwrap<ReportCardRow[]>(this.api.get(`/report-cards/transcript/${studentId}`, { cacheKey: `student:transcript:${studentId}`, cacheTtlMs: TTL_SHORT }));
  }

  listDiscussions(): Promise<DiscussionThreadRow[]> {
    return this.unwrap<DiscussionThreadRow[]>(this.api.get('/discussions', { cacheKey: 'student:discussions', cacheTtlMs: TTL_SHORT }));
  }

  getDiscussion(id: string): Promise<DiscussionThreadRow> {
    return this.unwrap<DiscussionThreadRow>(this.api.get(`/discussions/${id}`, { cacheKey: `student:discussion:${id}`, cacheTtlMs: TTL_SHORT }));
  }

  createDiscussionThread(payload: Pick<DiscussionThreadRow, 'class_subject_id' | 'title' | 'body'>): Promise<DiscussionThreadRow> {
    return this.unwrap<DiscussionThreadRow>(this.api.post('/discussions', payload));
  }

  createDiscussionMessage(id: string, message: string): Promise<DiscussionMessageRow> {
    return this.unwrap<DiscussionMessageRow>(this.api.post(`/discussions/${id}/messages`, { message }));
  }

  private async unwrap<T>(observable: Observable<ApiResponse<T>>): Promise<T> {
    const response = (await firstValueFrom(observable)) as ApiResponse<T>;
    return response.data;
  }
}
