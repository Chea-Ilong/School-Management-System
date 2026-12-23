import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { AnalyticsFilters, AnalyticsService, AttendanceSummary, ClassOption, SubjectOption, TopStudentRow } from '../data/analytics.service';
import { ChartConfiguration, ChartType } from 'chart.js';
import { finalize, forkJoin } from 'rxjs';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [FormsModule, BaseChartDirective],
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './analytics-dashboard.component.html',
  styleUrl: './analytics-dashboard.component.css'
})
export class AnalyticsDashboardComponent implements OnInit {
  private analyticsService = inject(AnalyticsService);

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

  // Attendance Trends (Line Chart)
  public attendanceChartData: ChartConfiguration['data'] = {
    datasets: [],
    labels: []
  };
  public attendanceChartOptions: ChartConfiguration['options'] = { responsive: true };
  public attendanceChartType: ChartType = 'line';

  // Grade Distributions (Bar Chart)
  public gradeChartData: ChartConfiguration['data'] = {
    datasets: [],
    labels: []
  };
  public gradeChartOptions: ChartConfiguration['options'] = { responsive: true };
  public gradeChartType: ChartType = 'bar';

  // Monthly Revenue (Pie Chart)
  public revenueChartData: ChartConfiguration['data'] = {
    datasets: [],
    labels: []
  };
  public revenueChartOptions: ChartConfiguration['options'] = { responsive: true };
  public revenueChartType: ChartType = 'pie';

  // Enrollment Trends (Line Chart)
  public enrollmentChartData: ChartConfiguration['data'] = {
    datasets: [],
    labels: []
  };
  public enrollmentChartOptions: ChartConfiguration['options'] = { responsive: true };
  public enrollmentChartType: ChartType = 'line';

  // Assignment Completion (Doughnut)
  public assignmentChartData: ChartConfiguration['data'] = {
    datasets: [],
    labels: []
  };
  public assignmentChartOptions: ChartConfiguration['options'] = { responsive: true };
  public assignmentChartType: ChartType = 'doughnut';

  // Quiz Performance (Bar)
  public quizChartData: ChartConfiguration['data'] = {
    datasets: [],
    labels: []
  };
  public quizChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    scales: {
      y: {
        min: 0,
        max: 100
      }
    }
  };
  public quizChartType: ChartType = 'bar';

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
      monthlyRevenue: this.analyticsService.getMonthlyRevenue(filters),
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
          this.setAttendanceTrends(result.attendanceTrends.data);
          this.setGradeDistributions(result.gradeDistributions.data);
          this.setMonthlyRevenue(result.monthlyRevenue.data);
          this.setEnrollmentTrends(result.enrollmentTrends.data);
          this.setAssignmentCompletion(result.assignmentCompletion.data);
          this.setQuizPerformance(result.quizPerformance.data);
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

  private setAttendanceTrends(trends: Record<string, { present: number; absent: number }>): void {
    const labels = Object.keys(trends).sort();
    const presentData = labels.map(day => trends[day].present || 0);
    const absentData = labels.map(day => trends[day].absent || 0);

    this.attendanceChartData = {
      labels: labels,
      datasets: [
        { data: presentData, label: 'Present', borderColor: '#4CAF50', backgroundColor: 'rgba(76, 175, 80, 0.2)' },
        { data: absentData, label: 'Absent', borderColor: '#F44336', backgroundColor: 'rgba(244, 67, 54, 0.2)' }
      ]
    };
  }

  private setGradeDistributions(dist: Record<string, number>): void {
    this.gradeChartData = {
      labels: Object.keys(dist),
      datasets: [
        { data: Object.values(dist), label: 'Grade Distributions', backgroundColor: '#2196F3' }
      ]
    };
  }

  private setMonthlyRevenue(revenue: Record<string, number>): void {
    this.revenueChartData = {
      labels: Object.keys(revenue).sort(),
      datasets: [
        {
          data: Object.keys(revenue).sort().map(k => revenue[k]),
          label: 'Revenue',
          backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
        }
      ]
    };
  }

  private setEnrollmentTrends(trends: Record<string, number>): void {
    const labels = Object.keys(trends).sort();
    this.enrollmentChartData = {
      labels,
      datasets: [
        {
          data: labels.map((label) => trends[label] || 0),
          label: 'New Enrollments',
          borderColor: '#006D77',
          backgroundColor: 'rgba(0, 109, 119, 0.2)'
        }
      ]
    };
  }

  private setAssignmentCompletion(data: { assigned?: number; submitted?: number }): void {
    const pending = Math.max(0, Number(data.assigned || 0) - Number(data.submitted || 0));
    this.assignmentChartData = {
      labels: ['Submitted', 'Pending'],
      datasets: [
        {
          data: [Number(data.submitted || 0), pending],
          label: 'Assignment Completion',
          backgroundColor: ['#4CAF50', '#12428C']
        }
      ]
    };
  }

  private setQuizPerformance(metrics: { avg_score?: number; pass_rate?: number }): void {
    this.quizChartData = {
      labels: ['Average Score', 'Pass Rate'],
      datasets: [
        {
          data: [Number(metrics.avg_score || 0), Number(metrics.pass_rate || 0)],
          label: 'Quiz Performance %',
          backgroundColor: ['#36A2EB', '#9966FF']
        }
      ]
    };
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
