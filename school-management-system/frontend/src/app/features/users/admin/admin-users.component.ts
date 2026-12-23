
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UsersApi } from '../data/users.api';
import { UserRow } from '../data/users.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Manage users</h2>
    <p class="page-subtitle">Provision login accounts before linking them to student or teacher profiles</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ total }} users</p>
      <p class="page-toolbar-meta">Create the login first, then link it on the Students or Teachers page</p>
    </div>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-4 md:grid-cols-5">
      <label class="field">
        <span>Full name</span>
        <input formControlName="full_name" class="app-input" />
      </label>
      <label class="field">
        <span>Email</span>
        <input formControlName="email" class="app-input" />
      </label>
      <label class="field">
        <span>Role</span>
        <select formControlName="role" class="app-input">
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="admin">Admin</option>
          <option value="parent">Parent</option>
        </select>
      </label>
      <label class="field">
        <span>Temporary password</span>
        <input formControlName="password" type="password" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Create user</button>
    </form>

    <section class="list-toolbar">
      <input class="app-input" placeholder="Search name or email" aria-label="Search name or email" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" aria-label="Role" [(ngModel)]="roleFilter" (change)="load(1)">
        <option value="">All roles</option>
        <option value="admin">Admin</option>
        <option value="teacher">Teacher</option>
        <option value="student">Student</option>
        <option value="parent">Parent</option>
      </select>
      <select class="app-input" aria-label="Rows per page" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 per page</option>
        <option [ngValue]="20">20 per page</option>
        <option [ngValue]="50">50 per page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    @if (loading && !users.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredUsers.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
        <tbody>
          @for (user of filteredUsers; track user.id) {
          <tr>
            <td>{{ user.full_name }}</td>
            <td>{{ user.email }}</td>
            <td class="capitalize">{{ user.role }}</td>
          </tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total users</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredUsers.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No users provisioned</p>
      <p class="page-state-text">Create the first login account to start onboarding staff or students</p>
    </section>
    }
  `
})
export class AdminUsersComponent implements OnInit {
  private readonly usersApi = inject(UsersApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  users: UserRow[] = [];
  filteredUsers: UserRow[] = [];
  searchTerm = '';
  roleFilter = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    full_name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    role: ['student' as UserRow['role'], [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const response = await this.usersApi.listPage(page, this.limit);
      this.page = response.meta.page;
      this.limit = response.meta.limit;
      this.total = response.meta.total;
      this.totalPages = response.meta.totalPages;

      this.users = this.roleFilter ? response.rows.filter((row) => row.role === this.roleFilter) : response.rows;
      this.applySearch();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load users';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async add(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.usersApi.create({
        full_name: payload.full_name as string,
        email: payload.email as string,
        role: payload.role as UserRow['role'],
        password: payload.password as string
      });
      this.form.reset({
        full_name: '',
        email: '',
        role: 'student',
        password: ''
      });
      await this.load(this.page);
      this.success = 'User created. Link the account to a student or teacher profile if needed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create user';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredUsers = [...this.users];
      return;
    }

    this.filteredUsers = this.users.filter(
      (user) => user.full_name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term)
    );
  }

  exportCsv(): void {
    const header = ['id', 'full_name', 'email', 'role'];
    const lines = [
      header.join(','),
      ...this.filteredUsers.map((user) => [user.id, this.escape(user.full_name), this.escape(user.email), user.role].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `users-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private escape(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
