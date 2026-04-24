import { Injectable, inject } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

const TTL_SHORT = 10_000;
const TTL_MEDIUM = 20_000;
const TTL_LONG = 30_000;

export interface UserRow {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'teacher' | 'student' | 'parent';
}

export interface UserCreatePayload {
  full_name: string;
  email: string;
  password: string;
  role: UserRow['role'];
}

export interface ParentRow {
  id: string;
  user_id: string;
  phone: string | null;
  address: string | null;
}

export interface ParentLinkedStudentRow {
  id: string;
  user_id: string;
  student_code: string;
  relationship_type: string;
  users?: {
    full_name: string;
    email: string;
  };
}

export interface ParentStudentLinkResult {
  id?: string;
  parent_id?: string;
  student_id?: string;
  relationship_type?: string;
}

export interface ParentCreatePayload {
  user_id: string;
  phone?: string;
  address?: string;
}

export interface StudentRow {
  id: string;
  user_id: string;
  student_code: string;
  date_of_birth: string | null;
  gender: string | null;
  phone: string | null;
  address: string | null;
}

export interface TeacherRow {
  id: string;
  user_id: string;
  teacher_code: string;
  specialization: string | null;
  phone: string | null;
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

export interface EnrollmentRow {
  id: string;
  student_id: string;
  class_id: string;
}

export interface ClassSubjectRow {
  id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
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
  created_by: string | null;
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
  generated_by: string | null;
  published_at: string | null;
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

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuditLogRow {
  id: string;
  actor_user_id: string | null;
  actor_role: 'admin' | 'teacher' | 'student' | 'parent' | null;
  action: string;
  resource: string;
  resource_id: string | null;
  path: string;
  status_code: number;
  success: boolean;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AuditLogListResponse {
  rows: AuditLogRow[];
  meta: PaginationMeta;
}

interface PaginatedResult<T> {
  rows: T[];
  meta: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly api = inject(ApiService);

  private async pagedList<T>(path: string, page: number, limit: number, cacheKey: string, cacheTtlMs: number): Promise<PaginatedResult<T>> {
    const response = await this.unwrap<T[] | PaginatedResult<T>>(
      this.api.get(`${path}?page=${page}&limit=${limit}`, {
        cacheKey: `${cacheKey}:${page}:${limit}`,
        cacheTtlMs
      })
    );

    if (Array.isArray(response)) {
      return {
        rows: response,
        meta: { page, limit, total: response.length, totalPages: 1 }
      };
    }

    return response;
  }

  listUsers(): Promise<UserRow[]> {
    return this.unwrap<UserRow[]>(this.api.get('/users', { cacheKey: 'admin:users', cacheTtlMs: TTL_SHORT }));
  }

  async listUsersPaged(page = 1, limit = 10): Promise<PaginatedResult<UserRow>> {
    return this.pagedList<UserRow>('/users', page, limit, 'admin:users:paged', TTL_SHORT);
  }

  createUser(payload: UserCreatePayload): Promise<UserRow> {
    return this.unwrap<UserRow>(this.api.post('/users', payload));
  }

  listStudents(): Promise<StudentRow[]> {
    return this.unwrap<StudentRow[]>(this.api.get('/students', { cacheKey: 'admin:students', cacheTtlMs: TTL_SHORT }));
  }

  async listStudentsPaged(page = 1, limit = 10): Promise<PaginatedResult<StudentRow>> {
    return this.pagedList<StudentRow>('/students', page, limit, 'admin:students:paged', TTL_SHORT);
  }

  createStudent(payload: Partial<StudentRow>): Promise<StudentRow> {
    return this.unwrap<StudentRow>(this.api.post('/students', payload));
  }

  deleteStudent(id: string): Promise<StudentRow> {
    return this.unwrap<StudentRow>(this.api.delete(`/students/${id}`));
  }

  listTeachers(): Promise<TeacherRow[]> {
    return this.unwrap<TeacherRow[]>(this.api.get('/teachers', { cacheKey: 'admin:teachers', cacheTtlMs: TTL_SHORT }));
  }

  listTeachersPaged(page = 1, limit = 10): Promise<PaginatedResult<TeacherRow>> {
    return this.pagedList<TeacherRow>('/teachers', page, limit, 'admin:teachers:paged', TTL_SHORT);
  }

  createTeacher(payload: Partial<TeacherRow>): Promise<TeacherRow> {
    return this.unwrap<TeacherRow>(this.api.post('/teachers', payload));
  }

  deleteTeacher(id: string): Promise<TeacherRow> {
    return this.unwrap<TeacherRow>(this.api.delete(`/teachers/${id}`));
  }

  listClasses(): Promise<ClassRow[]> {
    return this.unwrap<ClassRow[]>(this.api.get('/classes', { cacheKey: 'admin:classes', cacheTtlMs: TTL_MEDIUM }));
  }

  listClassesPaged(page = 1, limit = 10): Promise<PaginatedResult<ClassRow>> {
    return this.pagedList<ClassRow>('/classes', page, limit, 'admin:classes:paged', TTL_MEDIUM);
  }

  createClass(payload: Partial<ClassRow>): Promise<ClassRow> {
    return this.unwrap<ClassRow>(this.api.post('/classes', payload));
  }

  deleteClass(id: string): Promise<ClassRow> {
    return this.unwrap<ClassRow>(this.api.delete(`/classes/${id}`));
  }

  listSubjects(): Promise<SubjectRow[]> {
    return this.unwrap<SubjectRow[]>(this.api.get('/subjects', { cacheKey: 'admin:subjects', cacheTtlMs: TTL_LONG }));
  }

  listSubjectsPaged(page = 1, limit = 10): Promise<PaginatedResult<SubjectRow>> {
    return this.pagedList<SubjectRow>('/subjects', page, limit, 'admin:subjects:paged', TTL_LONG);
  }

  createSubject(payload: Partial<SubjectRow>): Promise<SubjectRow> {
    return this.unwrap<SubjectRow>(this.api.post('/subjects', payload));
  }

  deleteSubject(id: string): Promise<SubjectRow> {
    return this.unwrap<SubjectRow>(this.api.delete(`/subjects/${id}`));
  }

  listEnrollments(): Promise<EnrollmentRow[]> {
    return this.unwrap<EnrollmentRow[]>(this.api.get('/enrollments', { cacheKey: 'admin:enrollments', cacheTtlMs: TTL_SHORT }));
  }

  listEnrollmentsPaged(page = 1, limit = 10): Promise<PaginatedResult<EnrollmentRow>> {
    return this.pagedList<EnrollmentRow>('/enrollments', page, limit, 'admin:enrollments:paged', TTL_SHORT);
  }

  createEnrollment(payload: Partial<EnrollmentRow>): Promise<EnrollmentRow> {
    return this.unwrap<EnrollmentRow>(this.api.post('/enrollments', payload));
  }

  deleteEnrollment(id: string): Promise<EnrollmentRow> {
    return this.unwrap<EnrollmentRow>(this.api.delete(`/enrollments/${id}`));
  }

  listClassSubjects(): Promise<ClassSubjectRow[]> {
    return this.unwrap<ClassSubjectRow[]>(this.api.get('/class-subjects', { cacheKey: 'admin:class-subjects', cacheTtlMs: TTL_SHORT }));
  }

  listClassSubjectsPaged(page = 1, limit = 10): Promise<PaginatedResult<ClassSubjectRow>> {
    return this.pagedList<ClassSubjectRow>('/class-subjects', page, limit, 'admin:class-subjects:paged', TTL_SHORT);
  }

  createClassSubject(payload: Partial<ClassSubjectRow>): Promise<ClassSubjectRow> {
    return this.unwrap<ClassSubjectRow>(this.api.post('/class-subjects', payload));
  }

  deleteClassSubject(id: string): Promise<ClassSubjectRow> {
    return this.unwrap<ClassSubjectRow>(this.api.delete(`/class-subjects/${id}`));
  }

  listAnnouncements(): Promise<AnnouncementRow[]> {
    return this.unwrap<AnnouncementRow[]>(this.api.get('/announcements', { cacheKey: 'admin:announcements', cacheTtlMs: TTL_SHORT }));
  }

  listAnnouncementsPaged(page = 1, limit = 10): Promise<PaginatedResult<AnnouncementRow>> {
    return this.pagedList<AnnouncementRow>('/announcements', page, limit, 'admin:announcements:paged', TTL_SHORT);
  }

  createAnnouncement(payload: Partial<AnnouncementRow>): Promise<AnnouncementRow> {
    return this.unwrap<AnnouncementRow>(this.api.post('/announcements', payload));
  }

  deleteAnnouncement(id: string): Promise<AnnouncementRow> {
    return this.unwrap<AnnouncementRow>(this.api.delete(`/announcements/${id}`));
  }

  listTimetable(): Promise<TimetableEntryRow[]> {
    return this.unwrap<TimetableEntryRow[]>(this.api.get('/timetable', { cacheKey: 'admin:timetable', cacheTtlMs: TTL_SHORT }));
  }

  createTimetable(payload: Partial<TimetableEntryRow>): Promise<TimetableEntryRow> {
    return this.unwrap<TimetableEntryRow>(this.api.post('/timetable', payload));
  }

  deleteTimetable(id: string): Promise<TimetableEntryRow> {
    return this.unwrap<TimetableEntryRow>(this.api.delete(`/timetable/${id}`));
  }

  listCalendarEvents(): Promise<CalendarEventRow[]> {
    return this.unwrap<CalendarEventRow[]>(this.api.get('/calendar-events', { cacheKey: 'admin:calendar-events', cacheTtlMs: TTL_SHORT }));
  }

  createCalendarEvent(payload: Partial<CalendarEventRow>): Promise<CalendarEventRow> {
    return this.unwrap<CalendarEventRow>(this.api.post('/calendar-events', payload));
  }

  deleteCalendarEvent(id: string): Promise<CalendarEventRow> {
    return this.unwrap<CalendarEventRow>(this.api.delete(`/calendar-events/${id}`));
  }

  listReportCards(): Promise<ReportCardRow[]> {
    return this.unwrap<ReportCardRow[]>(this.api.get('/report-cards', { cacheKey: 'admin:report-cards', cacheTtlMs: TTL_SHORT }));
  }

  generateReportCard(payload: {
    student_id: string;
    class_id: string;
    term_label: string;
    academic_year: string;
    teacher_comment?: string | null;
    admin_comment?: string | null;
  }): Promise<ReportCardRow> {
    return this.unwrap<ReportCardRow>(this.api.post('/report-cards', payload));
  }

  publishReportCard(id: string, admin_comment?: string): Promise<ReportCardRow> {
    return this.unwrap<ReportCardRow>(this.api.put(`/report-cards/${id}/publish`, { admin_comment }));
  }

  getTranscript(studentId: string): Promise<ReportCardRow[]> {
    return this.unwrap<ReportCardRow[]>(this.api.get(`/report-cards/transcript/${studentId}`, { cacheKey: `admin:transcript:${studentId}`, cacheTtlMs: TTL_SHORT }));
  }

  
  listParents(): Promise<ParentRow[]> {
    return this.unwrap<ParentRow[]>(this.api.get('/parents', { cacheKey: 'admin:parents', cacheTtlMs: TTL_SHORT }));
  }

  createParent(payload: ParentCreatePayload): Promise<ParentRow> {
    return this.unwrap<ParentRow>(this.api.post('/parents', payload));
  }

  deleteParent(id: string): Promise<ParentRow> {
    return this.unwrap<ParentRow>(this.api.delete(`/parents/${id}`));
  }

  getParentLinkedStudents(parentId: string): Promise<ParentLinkedStudentRow[]> {
    return this.unwrap<ParentLinkedStudentRow[]>(this.api.get(`/parents/${parentId}/students`, { cacheKey: `admin:parent-students:${parentId}` }));
  }

  linkStudentToParent(parentId: string, studentId: string, relationshipType = 'guardian'): Promise<ParentStudentLinkResult> {
    return this.unwrap<ParentStudentLinkResult>(this.api.post(`/parents/${parentId}/students`, { student_id: studentId, relationship_type: relationshipType }));
  }

  unlinkStudentFromParent(parentId: string, studentId: string): Promise<ParentStudentLinkResult> {
    return this.unwrap<ParentStudentLinkResult>(this.api.delete(`/parents/${parentId}/students/${studentId}`));
  }

  listDiscussions(): Promise<DiscussionThreadRow[]> {
    return this.unwrap<DiscussionThreadRow[]>(this.api.get('/discussions', { cacheKey: 'admin:discussions', cacheTtlMs: TTL_SHORT }));
  }

  getDiscussion(id: string): Promise<DiscussionThreadRow> {
    return this.unwrap<DiscussionThreadRow>(this.api.get(`/discussions/${id}`, { cacheKey: `admin:discussion:${id}`, cacheTtlMs: TTL_SHORT }));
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

  listAuditLogs(params: {
    page?: number;
    limit?: number;
    actor_role?: string;
    action?: string;
    resource?: string;
    success?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<AuditLogListResponse> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).length > 0) {
        query.set(key, String(value));
      }
    });

    return this.unwrap<AuditLogListResponse>(
      this.api.get(`/audit-logs${query.size ? `?${query.toString()}` : ''}`, {
        cacheKey: `admin:audit-logs:${query.toString()}`,
        cacheTtlMs: 5_000
      })
    );
  }

  private async unwrap<T>(source: Observable<ApiResponse<T>>): Promise<T> {
    const response = await firstValueFrom(source);
    return response.data;
  }
}
