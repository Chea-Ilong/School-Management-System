import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { StudentsApi } from '../data/students.api';
import { StudentRow } from '../data/students.types';
import { UsersApi } from '../../users/data/users.api';
import { UserRow } from '../../users/data/users.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-students',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Manage students</h2>
    <p class="page-subtitle">Create student profiles by linking existing users with the student role</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ total }} student profiles</p>
      <p class="page-toolbar-meta">{{ studentUsers.length }} eligible student users available to link</p>
    </div>
    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-4 md:grid-cols-3">
      <label class="field">
        <span>User account</span>
        <select formControlName="user_id" class="app-input">
          <option value="">Choose a user account</option>
          @for (u of studentUsers; track u.id) {
            <option [value]="u.id">{{ u.full_name }} ({{ u.email }})</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Student code</span>
        <input formControlName="student_code" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Add student</button>
    </form>

    <section class="list-toolbar">
      <input class="app-input" placeholder="Search student code" aria-label="Search student code" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" aria-label="Rows per page" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 per page</option>
        <option [ngValue]="20">20 per page</option>
        <option [ngValue]="50">50 per page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    @if (loading && !students.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredStudents.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Code</th><th>User</th><th></th></tr></thead>
        <tbody>
          @for (s of filteredStudents; track s.id) {
            <tr><td>{{ s.student_code }}</td><td>{{ userLabel(s.user_id) }}</td><td><button class="btn-link-danger" (click)="remove(s.id)">Delete</button></td></tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total students</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredStudents.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No student profiles yet</p>
      <p class="page-state-text">Link a user with the student role to create the first student profile</p>
    </section>
    }
  `
})
export class AdminStudentsComponent implements OnInit {
  private readonly studentsApi = inject(StudentsApi);
  private readonly usersApi = inject(UsersApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  students: StudentRow[] = [];
  filteredStudents: StudentRow[] = [];
  users: UserRow[] = [];
  searchTerm = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    user_id: ['', [Validators.required]],
    student_code: ['', [Validators.required]]
  });

  get studentUsers(): UserRow[] {
    return this.users.filter((x) => x.role === 'student');
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const [studentResponse, users] = await Promise.all([this.studentsApi.listPage(page, this.limit), this.usersApi.list()]);
      this.page = studentResponse.meta.page;
      this.limit = studentResponse.meta.limit;
      this.total = studentResponse.meta.total;
      this.totalPages = studentResponse.meta.totalPages;
      this.students = studentResponse.rows;
      this.applySearch();
      this.users = users;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load students';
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
      await this.studentsApi.create({
        user_id: payload.user_id as string,
        student_code: payload.student_code as string
      });
      this.form.reset({ user_id: '', student_code: '' });
      await this.load(this.page);
      this.success = 'Student profile created.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create student';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this student profile? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.studentsApi.remove(id);
      await this.load(this.page);
      this.success = 'Student profile removed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete student';
      this.toast.error(this.error);
    }
  }

  userLabel(userId: string): string {
    const user = this.users.find((x) => x.id === userId);
    return user ? `${user.full_name} (${user.email})` : userId;
  }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredStudents = [...this.students];
      return;
    }

    this.filteredStudents = this.students.filter((row) => row.student_code.toLowerCase().includes(term));
  }

  exportCsv(): void {
    const lines = [
      'id,student_code,user',
      ...this.filteredStudents.map((row) => `${row.id},${this.wrap(row.student_code)},${this.wrap(this.userLabel(row.user_id))}`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `students-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
