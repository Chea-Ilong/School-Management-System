import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AnnouncementsApi } from '../../announcements/data/announcements.api';
import { AnnouncementRow } from '../../announcements/data/announcements.types';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-announcements',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, LoadingSkeletonComponent],
  template: `
    <h2 class="page-title">Announcements</h2>
    <p class="page-subtitle">Publish updates for everyone or target a specific school role.</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }
    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ announcements.length }} announcements published</p>
      <p class="page-toolbar-meta">Target a role or leave it open to everyone</p>
    </div>

    <section class="app-card mt-4 grid gap-3 md:grid-cols-4">
      <input class="app-input" placeholder="Search title/content" [(ngModel)]="searchTerm" (input)="applySearch()" />
      <select class="app-input" [(ngModel)]="targetFilter" (change)="applySearch()">
        <option value="">All targets</option>
        <option value="admin">Admin</option>
        <option value="teacher">Teacher</option>
        <option value="student">Student</option>
        <option value="all">All</option>
      </select>
      <select class="app-input" [(ngModel)]="limit" (change)="load(1)">
        <option [ngValue]="10">10 / page</option>
        <option [ngValue]="20">20 / page</option>
        <option [ngValue]="50">50 / page</option>
      </select>
      <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
    </section>

    <form [formGroup]="form" (ngSubmit)="add()" class="app-card mt-4 grid gap-3 md:grid-cols-4">
      <input formControlName="title" placeholder="Title" class="app-input" />
      <input formControlName="content" placeholder="Content" class="app-input" />
      <select formControlName="target_role" class="app-input">
        <option [ngValue]="null">All</option>
        <option value="admin">Admin</option>
        <option value="teacher">Teacher</option>
        <option value="student">Student</option>
      </select>
      <button class="btn-primary" [disabled]="form.invalid || loading">Post</button>
    </form>

    @if (loading && !announcements.length) {
      <app-loading-skeleton [rows]="6"></app-loading-skeleton>
    }

    @if (filteredAnnouncements.length) {
    <section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Title</th><th>Content</th><th>Target</th><th></th></tr></thead>
        <tbody>
          @for (a of filteredAnnouncements; track a.id) {
          <tr class="border-t">
            <td class="py-2">{{ a.title }}</td>
            <td>{{ a.content }}</td>
            <td>{{ a.target_role || 'all' }}</td>
            <td><button class="btn-link-danger" (click)="remove(a.id)">Delete</button></td>
          </tr>
          }
        </tbody>
      </table>

      <div class="page-toolbar mt-4">
        <p class="page-toolbar-meta">Page {{ page }} of {{ totalPages }} · {{ total }} total announcements</p>
        <div class="flex gap-2">
          <button class="btn-secondary" (click)="load(page - 1)" [disabled]="page <= 1">Previous</button>
          <button class="btn-secondary" (click)="load(page + 1)" [disabled]="page >= totalPages">Next</button>
        </div>
      </div>
    </section>
    }

    @if (!loading && !error && !filteredAnnouncements.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No announcements yet</p>
      <p class="page-state-text">Publish the first announcement to communicate with staff or students.</p>
    </section>
    }
  `
})
export class AdminAnnouncementsComponent implements OnInit {
  private readonly announcementsApi = inject(AnnouncementsApi);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  loading = true;
  error = '';
  success = '';
  announcements: AnnouncementRow[] = [];
  filteredAnnouncements: AnnouncementRow[] = [];
  searchTerm = '';
  targetFilter = '';
  page = 1;
  limit = 10;
  total = 0;
  totalPages = 1;

  readonly form = this.fb.group({
    title: ['', [Validators.required]],
    content: ['', [Validators.required]],
    target_role: [null as 'admin' | 'teacher' | 'student' | null]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const response = await this.announcementsApi.listPage(page, this.limit);
      this.page = response.meta.page;
      this.limit = response.meta.limit;
      this.total = response.meta.total;
      this.totalPages = response.meta.totalPages;
      this.announcements = response.rows;
      this.applySearch();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load announcements';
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
      await this.announcementsApi.create({
        title: payload.title as string,
        content: payload.content as string,
        target_role: payload.target_role
      });
      this.form.reset({ target_role: null });
      await this.load(this.page);
      this.success = 'Announcement published.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create announcement';
      this.toast.error(this.error);
    } finally {
      this.loading = false;
    }
  }

  async remove(id: string): Promise<void> {
    const confirmed = window.confirm('Delete this announcement? This action cannot be undone.');
    if (!confirmed) return;

    try {
      this.error = '';
      this.success = '';
      await this.announcementsApi.remove(id);
      await this.load(this.page);
      this.success = 'Announcement deleted.';
      this.toast.success(this.success);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to delete announcement';
      this.toast.error(this.error);
    }
  }

  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();
    this.filteredAnnouncements = this.announcements.filter((row) => {
      const target = row.target_role || 'all';
      const matchesTarget = !this.targetFilter || target === this.targetFilter;
      const matchesText = !term || `${row.title} ${row.content}`.toLowerCase().includes(term);
      return matchesTarget && matchesText;
    });
  }

  exportCsv(): void {
    const lines = [
      'id,title,content,target_role',
      ...this.filteredAnnouncements.map((row) => [
        row.id,
        this.wrap(row.title),
        this.wrap(row.content),
        this.wrap(row.target_role || 'all')
      ].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `announcements-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private wrap(value: string): string {
    return `"${String(value || '').replace(/"/g, '""')}"`;
  }
}
