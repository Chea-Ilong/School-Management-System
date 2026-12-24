import { Component, OnInit, inject } from '@angular/core';

import { CurrentUserApi } from '../../../core/services/current-user.api';
import { AssignmentsApi } from '../../assignments/data/assignments.api';
import { AttendanceApi } from '../../attendance/data/attendance.api';
import { EnrollmentsApi } from '../../enrollments/data/enrollments.api';
import { GradesApi } from '../../grades/data/grades.api';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Student dashboard</h2>
    <p class="page-subtitle">Follow classes, assignments, attendance, and grades from one view</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading your dashboard</p>
      <p class="page-state-text">Pulling your classes, grades, and attendance summary</p>
    </section>
}

    @if (!loading && !error) {
<div class="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <article class="app-kpi"><p class="app-kpi-label">Enrolled classes</p><p class="app-kpi-value">{{ enrolledClasses }}</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Assignments</p><p class="app-kpi-value">{{ assignments }}</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Attendance</p><p class="app-kpi-value">{{ attendanceEntries }}</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Grades</p><p class="app-kpi-value">{{ grades }}</p></article>
    </div>
}
  `
})
export class StudentDashboardComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly enrollmentsApi = inject(EnrollmentsApi);
  private readonly attendanceApi = inject(AttendanceApi);
  private readonly gradesApi = inject(GradesApi);
  private readonly assignmentsApi = inject(AssignmentsApi);

  enrolledClasses = 0;
  assignments = 0;
  attendanceEntries = 0;
  grades = 0;
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const me = await this.currentUserApi.me();
      const studentId = me.profile?.id;
      if (!studentId) {
        this.error = 'Your student profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [enrollments, attendance, grades, assignments] = await Promise.all([
        this.enrollmentsApi.list(),
        this.attendanceApi.listForStudent(studentId),
        this.gradesApi.listForStudent(studentId),
        this.assignmentsApi.listForCurrentStudent()
      ]);

      this.enrolledClasses = new Set(enrollments.map((x) => x.class_id)).size;
      this.attendanceEntries = attendance.length;
      this.grades = grades.length;
      this.assignments = assignments.length;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load student dashboard';
    } finally {
      this.loading = false;
    }
  }
}
