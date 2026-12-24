import { Component, OnInit, effect, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { AnalyticsFilters, AnalyticsService, AttendanceSummary, ClassOption, SubjectOption, TopStudentRow } from '../data/analytics.service';
import { ChartConfiguration } from 'chart.js';
import { finalize, forkJoin, of } from 'rxjs';
import { SessionService } from '../../../core/services/session.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ChartColors, chartColors, chartOptions } from './chart-theme';

interface ChartData {
  attendance: Record<string, { present: number; absent: number }>;
  grades: Record<string, number>;
  revenue: Record<string, number>;
  enrollments: Record<string, number>;
}

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [FormsModule, BaseChartDirective],
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './analytics-dashboard.component.html'
})
export class AnalyticsDashboardComponent implements OnInit {
  private analyticsService = inject(AnalyticsService);

  // The API answers 403 to teachers here, which would fail the whole page.
  readonly showRevenue = inject(SessionService).role === 'admin';

  classes: ClassOption[] = [];
  subjects: SubjectOption[] = [];
  selectedClassId = '';
  selectedSubjectId = '';
  startDate = '';
  endDate = '';
  loading = false;
  error = '';
  attendanceSummary: AttendanceSummary = {
    today_attendance_rate: 0,
    weekly_attendance_rate: 0,
    overall_attendance_rate: 0,
    records_today: 0,
    records_week: 0
  };
  topStudents: TopStudentRow[] = [];

  assignments = { submitted: 0, assigned: 0, share: 0 };
  quizzes = { average: 0, passRate: 0 };

  attendanceChart: ChartConfiguration<'line'>['data'] = { datasets: [] };
  gradeChart: ChartConfiguration<'bar'>['data'] = { datasets: [] };
  enrollmentChart: ChartConfiguration<'bar'>['data'] = { datasets: [] };
  revenueChart: ChartConfiguration<'bar'>['data'] = { datasets: [] };

  attendanceOptions = chartOptions({ legend: true });
  barOptions = chartOptions();

  private trends: ChartData | null = null;

  constructor() {
    const theme = inject(ThemeService);

    // Canvas colours don't follow CSS, so the charts are redrawn when the theme changes.
    effect(() => {
      theme.mode();
      this.drawCharts();
    });
  }

  ngOnInit(): void {
    this.loadReferenceData();
    this.loadAll();
  }

  loadAll(): void {
    this.loading = true;
    this.error = '';

    const filters = this.filters;

    forkJoin({
      attendanceTrends: this.analyticsService.getAttendanceTrends(filters),
      gradeDistributions: this.analyticsService.getGradeDistributions(filters),
      monthlyRevenue: this.showRevenue ? this.analyticsService.getMonthlyRevenue(filters) : of({ data: {} }),
      enrollmentTrends: this.analyticsService.getEnrollmentTrends(filters),
      assignmentCompletion: this.analyticsService.getAssignmentCompletion(filters),
      quizPerformance: this.analyticsService.getQuizPerformance(filters),
      topStudents: this.analyticsService.getTopPerformingStudents(filters),
      attendanceSummary: this.analyticsService.getAttendanceSummary(filters)
    })
      .pipe(finalize(() => {
        this.loading = false;
      }))
      .subscribe({
        next: (result) => {
          this.trends = {
            attendance: result.attendanceTrends.data,
            grades: result.gradeDistributions.data,
            revenue: result.monthlyRevenue.data,
            enrollments: result.enrollmentTrends.data
          };
          this.drawCharts();
          this.setAssignmentCompletion(result.assignmentCompletion.data);
          this.quizzes = {
            average: Number(result.quizPerformance.data.avg_score || 0),
            passRate: Number(result.quizPerformance.data.pass_rate || 0)
          };
          this.topStudents = result.topStudents.data || [];
          this.attendanceSummary = result.attendanceSummary.data || this.attendanceSummary;
        },
        error: () => {
          this.error = 'Failed to load analytics dashboard data';
        }
      });
  }

  exportCsv(): void {
    const sections: string[] = [];

    sections.push('Attendance Summary');
    sections.push('today_attendance_rate,weekly_attendance_rate,overall_attendance_rate,records_today,records_week');
    sections.push([
      this.attendanceSummary.today_attendance_rate,
      this.attendanceSummary.weekly_attendance_rate,
      this.attendanceSummary.overall_attendance_rate,
      this.attendanceSummary.records_today,
      this.attendanceSummary.records_week
    ].join(','));
    sections.push('');

    sections.push('Top Performing Students');
    sections.push('student_code,full_name,avg_score,graded_items');
    this.topStudents.forEach((student) => {
      sections.push([
        this.wrap(student.student_code),
        this.wrap(student.full_name),
        student.avg_score,
        student.graded_items
      ].join(','));
    });

    const blob = new Blob([sections.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'analytics-summary.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  applyFilters(): void {
    this.loadAll();
  }

  resetFilters(): void {
    this.selectedClassId = '';
    this.selectedSubjectId = '';
    this.startDate = '';
    this.endDate = '';
    this.loadAll();
  }

  private get filters(): AnalyticsFilters {
    return {
      class_id: this.selectedClassId || undefined,
      subject_id: this.selectedSubjectId || undefined,
      start_date: this.startDate || undefined,
      end_date: this.endDate || undefined
    };
  }

  private loadReferenceData(): void {
    this.analyticsService.getClasses().subscribe({
      next: (response) => {
        this.classes = response?.data || [];
      }
    });

    this.analyticsService.getSubjects().subscribe({
      next: (response) => {
        this.subjects = response?.data || [];
      }
    });
  }

  private drawCharts(): void {
    this.attendanceOptions = chartOptions({ legend: true });
    this.barOptions = chartOptions();
    if (!this.trends) {
      return;
    }

    const colors = chartColors();
    const { attendance, grades, revenue, enrollments } = this.trends;
    const days = Object.keys(attendance).sort();
    const line = { borderWidth: 2, pointRadius: days.length > 1 ? 0 : 4, pointHoverRadius: 5, tension: 0.3 };

    this.attendanceChart = {
      labels: days,
      datasets: [
        {
          ...line,
          label: 'Present',
          data: days.map((day) => attendance[day].present || 0),
          borderColor: colors.primary,
          pointBackgroundColor: colors.primary,
          backgroundColor: colors.primaryFill,
          fill: true
        },
        {
          ...line,
          label: 'Absent',
          data: days.map((day) => attendance[day].absent || 0),
          borderColor: colors.secondary,
          pointBackgroundColor: colors.secondary,
          backgroundColor: colors.secondary
        }
      ]
    };
    this.gradeChart = this.bars('Students', Object.keys(grades), grades, colors);
    this.enrollmentChart = this.bars('New enrollments', Object.keys(enrollments).sort(), enrollments, colors);
    this.revenueChart = this.bars('Revenue', Object.keys(revenue).sort(), revenue, colors);
  }

  private bars(label: string, labels: string[], values: Record<string, number>, colors: ChartColors): ChartConfiguration<'bar'>['data'] {
    return {
      labels,
      datasets: [
        { label, data: labels.map((key) => values[key] || 0), backgroundColor: colors.primary, borderRadius: 4, maxBarThickness: 36 }
      ]
    };
  }

  private setAssignmentCompletion(data: { assigned?: number; submitted?: number }): void {
    const assigned = Number(data.assigned || 0);
    const submitted = Number(data.submitted || 0);
    this.assignments = { assigned, submitted, share: assigned ? Math.min(100, Math.round((submitted / assigned) * 100)) : 0 };
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
