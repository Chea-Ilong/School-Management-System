import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface ParentStudentRow {
  id: string; // the student_id
  user_id: string;
  student_code: string;
  relationship_type: string;
  users?: {
    full_name: string;
    email: string;
  }
}

export interface ParentStudentAttendance {
  id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  class_id: string;
}

export interface ParentStudentGrade {
  id: string;
  assignment_id: string;
  score: number;
  feedback?: string;
  assignments?: {
    title: string;
  }
}

export interface ParentStudentReportCard {
  id: string;
  term_label: string;
  academic_year: string;
  overall_average: number;
  status: string;
  teacher_comment?: string;
}

export interface ParentStudentAssignment {
  id: string;
  title: string;
  description?: string;
  due_date?: string;
}

export interface ParentStudentMaterialFile {
  original_name: string;
  storage_path: string;
}

export interface ParentStudentMaterial {
  id: string;
  title: string;
  description?: string;
  resource_url?: string;
  files?: ParentStudentMaterialFile[];
}

export interface ParentStudentTimetableEntry {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string;
}

export interface ParentStudentQuiz {
  id: string;
  title: string;
  available_from?: string;
  available_until?: string;
  time_limit_minutes?: number;
}

export interface ParentStudentAnnouncement {
  id: string;
  title: string;
  created_at: string;
  target_role?: string;
  content: string;
}

export interface ParentStudentCalendarEvent {
  id: string;
  title: string;
  description?: string;
  event_type?: string;
  starts_at: string;
  ends_at: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class ParentApiService {
  private readonly api = inject(ApiService);

  private async unwrap<T>(request: import('rxjs').Observable<ApiResponse<T>>): Promise<T> {
    const res = await firstValueFrom(request);
    if (!res.success) throw new Error(res.message || 'API Error');
    return res.data;
  }

  async getMyStudents(): Promise<ParentStudentRow[]> {
    return this.unwrap<ParentStudentRow[]>(this.api.get('/parents/students'));
  }

  async getStudentAttendance(studentId: string): Promise<ParentStudentAttendance[]> {
    return this.unwrap<ParentStudentAttendance[]>(this.api.get(`/parents/students/${studentId}/attendance`));
  }

  async getStudentGrades(studentId: string): Promise<ParentStudentGrade[]> {
    return this.unwrap<ParentStudentGrade[]>(this.api.get(`/parents/students/${studentId}/grades`));
  }

  async getStudentReportCards(studentId: string): Promise<ParentStudentReportCard[]> {
    return this.unwrap<ParentStudentReportCard[]>(this.api.get(`/parents/students/${studentId}/report-cards`));
  }

  async getStudentAssignments(studentId: string): Promise<ParentStudentAssignment[]> {
    return this.unwrap<ParentStudentAssignment[]>(this.api.get(`/parents/students/${studentId}/assignments`));
  }

  async getStudentMaterials(studentId: string): Promise<ParentStudentMaterial[]> {
    return this.unwrap<ParentStudentMaterial[]>(this.api.get(`/parents/students/${studentId}/materials`));
  }

  async getStudentTimetable(studentId: string): Promise<ParentStudentTimetableEntry[]> {
    return this.unwrap<ParentStudentTimetableEntry[]>(this.api.get(`/parents/students/${studentId}/timetable`));
  }

  async getStudentQuizzes(studentId: string): Promise<ParentStudentQuiz[]> {
    return this.unwrap<ParentStudentQuiz[]>(this.api.get(`/parents/students/${studentId}/quizzes`));
  }

  async getStudentAnnouncements(studentId: string): Promise<ParentStudentAnnouncement[]> {
    return this.unwrap<ParentStudentAnnouncement[]>(this.api.get(`/parents/students/${studentId}/announcements`));
  }

  async getStudentCalendarEvents(studentId: string): Promise<ParentStudentCalendarEvent[]> {
    return this.unwrap<ParentStudentCalendarEvent[]>(this.api.get(`/parents/students/${studentId}/calendar-events`));
  }
}
