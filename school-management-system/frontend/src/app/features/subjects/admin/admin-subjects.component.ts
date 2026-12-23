import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SubjectsApi } from '../data/subjects.api';
import { SubjectRow } from '../data/subjects.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-subjects',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Manage subjects</h2>
    <p class="page-subtitle">Define the subject catalog that can be assigned to classes</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ total }} subjects</p>
      <p class="page-toolbar-meta">Keep subject codes unique and short for reporting</p>
    </div>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-4 md:grid-cols-3">
      <label class="field">
        <span>Subject name</span>
        <input formControlName="subject_name" class="app-input" />
      </label>
      <label class="field">
        <span>Subject code</span>
        <input formControlName="subject_code" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Add subject</button>
    </form>

    <section class="list-toolbar">
      <input class="app-input" placeholder="Search subject" aria-label="Search subject" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" aria-label="Rows per page" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 per page</option>
        <option [ngValue]="20">20 per page</option>
        <option [ngValue]="50">50 per page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    @if (loading && !subjects.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredSubjects.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Subject</th><th>Code</th><th></th></tr></thead>
        <tbody>
          @for (s of filteredSubjects; track s.id) {
            <tr><td>{{ s.subject_name }}</td><td>{{ s.subject_code }}</td><td><button class="btn-link-danger" (click)="remove(s.id)">Delete</button></td></tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total subjects</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredSubjects.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No subjects configured</p>
      <p class="page-state-text">Create the first subject so classes can be linked to teaching assignments</p>
    </section>
    }
  `
})
export class AdminSubjectsComponent implements OnInit {
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  subjects: SubjectRow[] = [];
  filteredSubjects: SubjectRow[] = [];
  searchTerm = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    subject_name: ['', [Validators.required]],
    subject_code: ['', [Validators.required]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const response = await this.subjectsApi.listPage(page, this.limit);
      this.page = response.meta.page;
      this.limit = response.meta.limit;
      this.total = response.meta.total;
      this.totalPages = response.meta.totalPages;
      this.subjects = response.rows;
      this.applySearch();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load subjects';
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
      await this.subjectsApi.create({
        subject_name: payload.subject_name as string,
        subject_code: payload.subject_code as string
      });
      this.form.reset({ subject_name: '', subject_code: '' });
      await this.load(this.page);
      this.success = 'Subject created.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create subject';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this subject? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.subjectsApi.remove(id);
      await this.load(this.page);
      this.success = 'Subject removed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete subject';
      this.toast.error(this.error);
    }
  }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredSubjects = [...this.subjects];
      return;
    }

    this.filteredSubjects = this.subjects.filter((row) =>
      `${row.subject_name} ${row.subject_code}`.toLowerCase().includes(term)
    );
  }

  exportCsv(): void {
    const lines = [
      'id,subject_name,subject_code',
      ...this.filteredSubjects.map((row) => [row.id, this.wrap(row.subject_name), this.wrap(row.subject_code)].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `subjects-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
