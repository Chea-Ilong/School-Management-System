import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { AttendanceApi } from '../data/attendance.api';
import { AttendanceRow } from '../data/attendance.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentSummaryRow } from '../../students/data/students.types';

@Component({
  selector: 'app-teacher-attendance',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Attendance</h2>
    <p class="page-subtitle">Record attendance for one student at a time</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading && !attendance.length) {
<section class="app-card page-state">
      <p class="page-state-title">Loading attendance workspace</p>
      <p class="page-state-text">Checking your assigned classes, students, and attendance history</p>
    </section>
}

    <form [formGroup]="form" (ngSubmit)="submit()" class="app-card mt-4 grid gap-4 md:grid-cols-5">
      <label class="field">
        <span>Student</span>
        <select formControlName="student_id" class="app-input"><option value="">Choose a student</option>@for (s of students; track s) {
<option [value]="s.id">{{ s.student_code }}</option>
}</select>
      </label>
      <label class="field">
        <span>Class</span>
        <select formControlName="class_id" class="app-input"><option value="">Choose a class</option>@for (c of classes; track c) {
<option [value]="c.id">{{ c.class_name }}</option>
}</select>
      </label>
      <label class="field">
        <span>Date</span>
        <input type="date" formControlName="date" class="app-input" />
      </label>
      <label class="field">
        <span>Status</span>
        <select formControlName="status" class="app-input"><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select>
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Mark</button>
    </form>

    @if (attendance.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Status</th></tr></thead>
        <tbody>
          @for (a of attendance; track a) {
<tr><td>{{ a.date | date: 'MMM d, y' }}</td><td>{{ studentCode(a.student_id) }}</td><td>{{ className(a.class_id) }}</td><td><span class="status" [attr.data-status]="a.status">{{ a.status }}</span></td></tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !attendance.length) {
<section class="app-card page-state">
      <p class="page-state-title">No attendance entries yet</p>
      <p class="page-state-text">Use the form above to record the first attendance entry for one of your classes</p>
    </section>
}
  `
})
export class TeacherAttendanceComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly attendanceApi = inject(AttendanceApi);
  private readonly fb = inject(FormBuilder);

  teacherId = '';
  classes: ClassRow[] = [];
  students: StudentSummaryRow[] = [];
  attendance: AttendanceRow[] = [];
  error = '';
  loading = false;

  readonly form = this.fb.group({
    student_id: ['', [Validators.required]],
    class_id: ['', [Validators.required]],
    date: ['', [Validators.required]],
    status: ['present', [Validators.required]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.error = '';
      const me = await this.currentUserApi.me();
      this.teacherId = me.profile?.id || '';
      if (!this.teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [classes, students, attendance] = await Promise.all([
        this.classesApi.list(),
        this.studentsApi.listSummaries(),
        this.attendanceApi.listMarkedBy(this.teacherId)
      ]);

      this.classes = classes;
      this.students = students;
      this.attendance = attendance;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load attendance';
    } finally {
      this.loading = false;
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid || !this.teacherId) return;

    try {
      this.loading = true;
      this.error = '';
      const payload = this.form.getRawValue();
      await this.attendanceApi.create({
        student_id: payload.student_id as string,
        class_id: payload.class_id as string,
        date: payload.date as string,
        status: payload.status as 'present' | 'absent' | 'late',
        marked_by: this.teacherId
      });
      this.form.patchValue({ status: 'present' });
      this.form.get('student_id')?.reset('');
      this.form.get('class_id')?.reset('');
      this.form.get('date')?.reset('');
      await this.load();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to mark attendance';
    } finally {
      this.loading = false;
    }
  }

  studentCode(id: string): string {
    return this.students.find((x) => x.id === id)?.student_code || id;
  }

  className(id: string): string {
    return this.classes.find((x) => x.id === id)?.class_name || id;
  }
}
