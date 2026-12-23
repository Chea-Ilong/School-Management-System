import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface AnalyticsFilters {
  class_id?: string;
  subject_id?: string;
  start_date?: string;
  end_date?: string;
}

export interface ClassOption {
  id: string;
  class_name: string;
}

export interface SubjectOption {
  id: string;
  subject_name: string;
}

export interface TopStudentRow {
  student_id: string;
  student_code: string;
  full_name: string;
  avg_score: number;
  graded_items: number;
}

export interface AttendanceSummary {
  today_attendance_rate: number;
  weekly_attendance_rate: number;
  overall_attendance_rate: number;
  records_today: number;
  records_week: number;
}

export interface AttendanceTrendPoint {
  present: number;
  absent: number;
}

export interface AssignmentCompletion {
  assigned: number;
  submitted: number;
}

export interface QuizPerformance {
  avg_score: number;
  pass_rate: number;
}

export type AttendanceTrendsData = Record<string, AttendanceTrendPoint>;
export type GradeDistributionsData = Record<string, number>;
export type MonthlyRevenueData = Record<string, number>;
export type EnrollmentTrendsData = Record<string, number>;

export interface AnalyticsResponse<T> {
  success: boolean;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private http = inject(HttpClient);

  private apiUrl = environment.apiUrl + '/analytics';

  getAttendanceTrends(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<AttendanceTrendsData>> {
    return this.http.get<AnalyticsResponse<AttendanceTrendsData>>(`${this.apiUrl}/attendance-trends`, { params: this.toParams(filters) });
  }

  getGradeDistributions(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<GradeDistributionsData>> {
    return this.http.get<AnalyticsResponse<GradeDistributionsData>>(`${this.apiUrl}/grade-distributions`, { params: this.toParams(filters) });
  }

  getMonthlyRevenue(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<MonthlyRevenueData>> {
    return this.http.get<AnalyticsResponse<MonthlyRevenueData>>(`${this.apiUrl}/monthly-revenue`, { params: this.toParams(filters) });
  }

  getEnrollmentTrends(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<EnrollmentTrendsData>> {
    return this.http.get<AnalyticsResponse<EnrollmentTrendsData>>(`${this.apiUrl}/enrollment-trends`, { params: this.toParams(filters) });
  }

  getAssignmentCompletion(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<AssignmentCompletion>> {
    return this.http.get<AnalyticsResponse<AssignmentCompletion>>(`${this.apiUrl}/assignment-completion`, { params: this.toParams(filters) });
  }

  getQuizPerformance(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<QuizPerformance>> {
    return this.http.get<AnalyticsResponse<QuizPerformance>>(`${this.apiUrl}/quiz-performance`, { params: this.toParams(filters) });
  }

  getTopPerformingStudents(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<TopStudentRow[]>> {
    return this.http.get<AnalyticsResponse<TopStudentRow[]>>(`${this.apiUrl}/top-performing-students`, { params: this.toParams(filters) });
  }

  getAttendanceSummary(filters: AnalyticsFilters = {}): Observable<AnalyticsResponse<AttendanceSummary>> {
    return this.http.get<AnalyticsResponse<AttendanceSummary>>(`${this.apiUrl}/attendance-summary`, { params: this.toParams(filters) });
  }

  getClasses(): Observable<AnalyticsResponse<ClassOption[]>> {
    return this.http.get<AnalyticsResponse<ClassOption[]>>(`${environment.apiUrl}/classes`);
  }

  getSubjects(): Observable<AnalyticsResponse<SubjectOption[]>> {
    return this.http.get<AnalyticsResponse<SubjectOption[]>>(`${environment.apiUrl}/subjects`);
  }

  private toParams(filters: AnalyticsFilters): Record<string, string> {
    return Object.entries(filters).reduce((acc, [key, value]) => {
      if (value) {
        acc[key] = value;
      }
      return acc;
    }, {} as Record<string, string>);
  }
}
