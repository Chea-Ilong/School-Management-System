import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { EnrollmentsApi } from '../data/enrollments.api';
import { EnrollmentRow } from '../data/enrollments.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentRow } from '../../students/data/students.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-enrollments',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Manage enrollments</h2>
    <p class="page-subtitle">Assign students to classes before attendance and grades are recorded</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ enrollments.length }} active enrollments</p>
      <p class="page-toolbar-meta">{{ students.length }} students and {{ classes.length }} classes available</p>
    </div>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-4 md:grid-cols-3">
      <label class="field">
        <span>Student</span>
        <select formControlName="student_id" class="app-input">
          <option value="">Choose a student</option>
          @for (s of students; track s.id) {
            <option [value]="s.id">{{ s.student_code }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Class</span>
        <select formControlName="class_id" class="app-input">
          <option value="">Choose a class</option>
          @for (c of classes; track c.id) {
            <option [value]="c.id">{{ c.class_name }}</option>
          }
        </select>
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Add enrollment</button>
    </form>

    <section class="list-toolbar">
      <input class="app-input" placeholder="Search student or class" aria-label="Search student or class" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" aria-label="Rows per page" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 per page</option>
        <option [ngValue]="20">20 per page</option>
        <option [ngValue]="50">50 per page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    @if (loading && !enrollments.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredEnrollments.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Student</th><th>Class</th><th></th></tr></thead>
        <tbody>
          @for (e of filteredEnrollments; track e.id) {
          <tr>
            <td>{{ studentCode(e.student_id) }}</td>
            <td>{{ className(e.class_id) }}</td>
            <td><button class="btn-link-danger" (click)="remove(e.id)">Delete</button></td>
          </tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total enrollments</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredEnrollments.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No enrollments yet</p>
      <p class="page-state-text">Assign students to classes to activate their teaching and reporting flows</p>
    </section>
    }
  `
})
export class AdminEnrollmentsComponent implements OnInit {
  private readonly enrollmentsApi = inject(EnrollmentsApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  enrollments: EnrollmentRow[] = [];
  filteredEnrollments: EnrollmentRow[] = [];
  students: StudentRow[] = [];
  classes: ClassRow[] = [];
  searchTerm = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    student_id: ['', [Validators.required]],
    class_id: ['', [Validators.required]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const [enrollmentResponse, students, classes] = await Promise.all([
        this.enrollmentsApi.listPage(page, this.limit),
        this.studentsApi.list(),
        this.classesApi.list()
      ]);
      this.page = enrollmentResponse.meta.page;
      this.limit = enrollmentResponse.meta.limit;
      this.total = enrollmentResponse.meta.total;
      this.totalPages = enrollmentResponse.meta.totalPages;
      this.enrollments = enrollmentResponse.rows;
      this.applySearch();
      this.students = students;
      this.classes = classes;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load enrollments';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async add(): Promise<void> {
    if (this.form.invalid) return;
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.enrollmentsApi.create({
        student_id: payload.student_id as string,
        class_id: payload.class_id as string
      });
      this.form.reset({ student_id: '', class_id: '' });
      await this.load(this.page);
      this.success = 'Enrollment added.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create enrollment';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this enrollment? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.enrollmentsApi.remove(id);
      await this.load(this.page);
      this.success = 'Enrollment removed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete enrollment';
      this.toast.error(this.error);
    }
  }

  studentCode(studentId: string): string {
    return this.students.find((x) => x.id === studentId)?.student_code || studentId;
  }

  className(classId: string): string {
    return this.classes.find((x) => x.id === classId)?.class_name || classId;
  }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredEnrollments = [...this.enrollments];
      return;
    }

    this.filteredEnrollments = this.enrollments.filter((row) =>
      `${this.studentCode(row.student_id)} ${this.className(row.class_id)}`.toLowerCase().includes(term)
    );
  }

  exportCsv(): void {
    const lines = [
      'id,student,class',
      ...this.filteredEnrollments.map((row) => [row.id, this.wrap(this.studentCode(row.student_id)), this.wrap(this.className(row.class_id))].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `enrollments-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
