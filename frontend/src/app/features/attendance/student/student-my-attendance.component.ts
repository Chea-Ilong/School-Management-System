import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';

import { CurrentUserApi } from '../../../core/services/current-user.api';
import { AttendanceApi } from '../data/attendance.api';
import { StudentAttendanceRow } from '../data/attendance.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';

@Component({
  selector: 'app-student-my-attendance',
  standalone: true,
  imports: [DatePipe],
  template: `
    <h2 class="page-title">My attendance</h2>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    <p class="page-subtitle">Attendance rate: <span class="font-semibold">{{ attendanceRate }}%</span></p>
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading attendance</p>
      <p class="page-state-text">Gathering your attendance history</p>
    </section>
}

    @if (!loading && attendance.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Date</th><th>Class</th><th>Status</th></tr></thead>
        <tbody>
          @for (a of attendance; track a) {
<tr><td>{{ a.date | date: 'MMM d, y' }}</td><td>{{ className(a.class_id) }}</td><td><span class="status" [attr.data-status]="a.status">{{ a.status }}</span></td></tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !attendance.length) {
<section class="app-card page-state">
      <p class="page-state-title">No attendance records yet</p>
      <p class="page-state-text">Your teachers have not recorded any attendance for you yet</p>
    </section>
}
  `
})
export class StudentMyAttendanceComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly attendanceApi = inject(AttendanceApi);
  private readonly classesApi = inject(ClassesApi);

  attendance: StudentAttendanceRow[] = [];
  classes: ClassRow[] = [];
  attendanceRate = 0;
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

      const [attendance, classes] = await Promise.all([
        this.attendanceApi.listForStudent(studentId),
        this.classesApi.list()
      ]);

      this.attendance = attendance;
      this.classes = classes;

      if (attendance.length) {
        const presentCount = attendance.filter((x) => x.status === 'present').length;
        this.attendanceRate = Math.round((presentCount / attendance.length) * 100);
      }
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load attendance';
    } finally {
      this.loading = false;
    }
  }

  className(id: string): string {
    return this.classes.find((x) => x.id === id)?.class_name || id;
  }
}
