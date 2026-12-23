import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-classes',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Manage Classes</h2>
    <p class="page-subtitle">Create the academic class structure used for schedules and enrollments.</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ classes.length }} classes configured</p>
      <p class="page-toolbar-meta">Use academic year values like 2025-2026 for consistency</p>
    </div>

    <section class="app-card mt-4 grid gap-3 md:grid-cols-4">
      <input class="app-input" placeholder="Search class" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 / page</option>
        <option [ngValue]="20">20 / page</option>
        <option [ngValue]="50">50 / page</option>
      </select>
      <div class="md:col-span-2">
        <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
      </div>
    </section>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-3 md:grid-cols-5">
      <input formControlName="class_name" placeholder="Class name" class="app-input" />
      <input formControlName="grade_level" placeholder="Grade" class="app-input" />
      <input formControlName="section" placeholder="Section" class="app-input" />
      <input formControlName="academic_year" placeholder="Academic year" class="app-input" />
      <button class="btn-primary" [disabled]="form.invalid || loading">Add Class</button>
    </form>

    @if (loading && !classes.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredClasses.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Class</th><th>Grade</th><th>Section</th><th>Year</th><th></th></tr></thead>
        <tbody>
          @for (c of filteredClasses; track c.id) {
            <tr class="border-t"><td class="py-2">{{ c.class_name }}</td><td>{{ c.grade_level || '-' }}</td><td>{{ c.section || '-' }}</td><td>{{ c.academic_year }}</td><td><button class="btn-link-danger" (click)="remove(c.id)">Delete</button></td></tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total classes</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredClasses.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No classes configured</p>
      <p class="page-state-text">Create the first class to start enrollments and teaching assignments.</p>
    </section>
    }
  `
})
export class AdminClassesComponent implements OnInit {
  private readonly classesApi = inject(ClassesApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  classes: ClassRow[] = [];
  filteredClasses: ClassRow[] = [];
  searchTerm = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    class_name: ['', [Validators.required]],
    grade_level: [''],
    section: [''],
    academic_year: ['', [Validators.required]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const response = await this.classesApi.listPage(page, this.limit);
      this.page = response.meta.page;
      this.limit = response.meta.limit;
      this.total = response.meta.total;
      this.totalPages = response.meta.totalPages;
      this.classes = response.rows;
      this.applySearch();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load classes';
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
      await this.classesApi.create({
        class_name: payload.class_name as string,
        grade_level: payload.grade_level || null,
        section: payload.section || null,
        academic_year: payload.academic_year as string
      });
      this.form.reset({ class_name: '', grade_level: '', section: '', academic_year: '' });
      await this.load(this.page);
      this.success = 'Class created.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create class';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this class? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.classesApi.remove(id);
      await this.load(this.page);
      this.success = 'Class removed.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete class';
      this.toast.error(this.error);
    }
  }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredClasses = [...this.classes];
      return;
    }

    this.filteredClasses = this.classes.filter((row) =>
      `${row.class_name} ${row.grade_level || ''} ${row.section || ''} ${row.academic_year}`.toLowerCase().includes(term)
    );
  }

  exportCsv(): void {
    const lines = [
      'id,class_name,grade_level,section,academic_year',
      ...this.filteredClasses.map((row) => [row.id, this.wrap(row.class_name), this.wrap(row.grade_level || ''), this.wrap(row.section || ''), this.wrap(row.academic_year)].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `classes-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
