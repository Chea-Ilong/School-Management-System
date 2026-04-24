import { Component, OnInit, inject } from '@angular/core';

import { TeacherApiService } from '../services/teacher-api.service';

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
  private readonly api = inject(TeacherApiService);

  assignedClasses = 0;
  assignments = 0;
  attendanceEntries = 0;
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const me = await this.api.me();
      const teacherId = me.profile?.id;
      if (!teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [classSubjects, assignments, attendance] = await Promise.all([
        this.api.listClassSubjects(teacherId),
        this.api.listAssignments(teacherId),
        this.api.listAttendance(teacherId)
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
