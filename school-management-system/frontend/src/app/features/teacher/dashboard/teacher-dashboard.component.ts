import { Component, OnInit, inject } from '@angular/core';

import { CurrentUserApi } from '../../../core/services/current-user.api';
import { AssignmentsApi } from '../../assignments/data/assignments.api';
import { AttendanceApi } from '../../attendance/data/attendance.api';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Teacher Dashboard</h2>
    <p class="page-subtitle">Track your workload, classes, and delivery progress.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading your dashboard</p>
      <p class="page-state-text">Preparing your teaching summary.</p>
    </section>
}

    @if (!loading && !error) {
<div class="mt-4 grid gap-4 md:grid-cols-3">
      <article class="app-kpi"><p class="app-kpi-label">Assigned Classes</p><p class="app-kpi-value">{{ assignedClasses }}</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Assignments</p><p class="app-kpi-value">{{ assignments }}</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Attendance Entries</p><p class="app-kpi-value">{{ attendanceEntries }}</p></article>
    </div>
}
  `
})
export class TeacherDashboardComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly assignmentsApi = inject(AssignmentsApi);
  private readonly attendanceApi = inject(AttendanceApi);

  assignedClasses = 0;
  assignments = 0;
  attendanceEntries = 0;
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const me = await this.currentUserApi.me();
      const teacherId = me.profile?.id;
      if (!teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [classSubjects, assignments, attendance] = await Promise.all([
        this.classSubjectsApi.listByTeacher(teacherId),
        this.assignmentsApi.listByTeacher(teacherId),
        this.attendanceApi.listMarkedBy(teacherId)
      ]);

      this.assignedClasses = new Set(classSubjects.map((x) => x.class_id)).size;
      this.assignments = assignments.length;
      this.attendanceEntries = attendance.length;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load teacher dashboard';
    } finally {
      this.loading = false;
    }
  }
}
