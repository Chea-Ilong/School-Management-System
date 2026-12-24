import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TeachersApi } from '../data/teachers.api';
import { TeacherRow } from '../data/teachers.types';
import { UsersApi } from '../../users/data/users.api';
import { UserRow } from '../../users/data/users.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-teachers',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Manage teachers</h2>
    <p class="page-subtitle">Create teacher profiles by linking existing users with the teacher role</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ total }} teacher profiles</p>
      <p class="page-toolbar-meta">{{ teacherUsers.length }} eligible teacher users available to link</p>
    </div>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-4 md:grid-cols-4">
      <label class="field">
        <span>User account</span>
        <select formControlName="user_id" class="app-input">
          <option value="">Choose a user account</option>
          @for (u of teacherUsers; track u.id) {
            <option [value]="u.id">{{ u.full_name }} ({{ u.email }})</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Teacher code</span>
        <input formControlName="teacher_code" class="app-input" />
      </label>
      <label class="field">
        <span>Specialization</span>
        <input formControlName="specialization" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Add teacher</button>
    </form>

    <section class="list-toolbar">
      <input class="app-input" placeholder="Search teacher code" aria-label="Search teacher code" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" aria-label="Rows per page" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 per page</option>
        <option [ngValue]="20">20 per page</option>
        <option [ngValue]="50">50 per page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    @if (loading && !teachers.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredTeachers.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Code</th><th>User</th><th>Specialization</th><th></th></tr></thead>
        <tbody>
          @for (t of filteredTeachers; track t.id) {
            <tr><td>{{ t.teacher_code }}</td><td>{{ userLabel(t.user_id) }}</td><td>{{ t.specialization || '-' }}</td><td><button class="btn-link-danger" (click)="remove(t.id)">Delete</button></td></tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total teachers</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredTeachers.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No teacher profiles yet</p>
      <p class="page-state-text">Link a user with the teacher role to create the first teacher profile</p>
    </section>
    }
  `
})
export class AdminTeachersComponent implements OnInit {
  private readonly teachersApi = inject(TeachersApi);
  private readonly usersApi = inject(UsersApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  teachers: TeacherRow[] = [];
  filteredTeachers: TeacherRow[] = [];
  users: UserRow[] = [];
  searchTerm = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    user_id: ['', [Validators.required]],
    teacher_code: ['', [Validators.required]],
    specialization: ['']
  });

  get teacherUsers(): UserRow[] {
    return this.users.filter((x) => x.role === 'teacher');
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const [teacherResponse, users] = await Promise.all([this.teachersApi.listPage(page, this.limit), this.usersApi.list()]);
      this.page = teacherResponse.meta.page;
      this.limit = teacherResponse.meta.limit;
      this.total = teacherResponse.meta.total;
      this.totalPages = teacherResponse.meta.totalPages;
      this.teachers = teacherResponse.rows;
      this.applySearch();
      this.users = users;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load teachers';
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
      await this.teachersApi.create({
        user_id: payload.user_id as string,
        teacher_code: payload.teacher_code as string,
        specialization: payload.specialization || null
      });
      this.form.reset({ user_id: '', teacher_code: '', specialization: '' });
      await this.load(this.page);
      this.success = 'Teacher profile created.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create teacher';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this teacher profile? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.teachersApi.remove(id);
      await this.load(this.page);
      this.success = 'Teacher profile removed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete teacher';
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
      this.filteredTeachers = [...this.teachers];
      return;
    }

    this.filteredTeachers = this.teachers.filter((row) => row.teacher_code.toLowerCase().includes(term));
  }

  exportCsv(): void {
    const lines = [
      'id,teacher_code,specialization,user',
      ...this.filteredTeachers.map((row) => [
        row.id,
        this.wrap(row.teacher_code),
        this.wrap(row.specialization || ''),
        this.wrap(this.userLabel(row.user_id))
      ].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `teachers-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
