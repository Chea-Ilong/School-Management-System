import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaginationMeta } from '../../../core/services/feature-api';
import { AuditLogsApi } from '../data/audit-logs.api';
import { AuditLogRow } from '../data/audit-logs.types';

@Component({
  selector: 'app-admin-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="page-title">Audit logs</h2>
    <p class="page-subtitle">See who changed what, and when</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }

    <section class="app-card mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <label class="field">
        <span>Role</span>
        <select class="app-input" [(ngModel)]="filters.actor_role">
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="teacher">Teacher</option>
          <option value="student">Student</option>
          <option value="parent">Parent</option>
        </select>
      </label>
      <label class="field">
        <span>Action</span>
        <select class="app-input" [(ngModel)]="filters.action">
          <option value="">All actions</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="PATCH">PATCH</option>
          <option value="DELETE">DELETE</option>
        </select>
      </label>
      <label class="field">
        <span>Resource</span>
        <input class="app-input" [(ngModel)]="filters.resource" placeholder="Resource (e.g. users)" />
      </label>
      <label class="field">
        <span>Result</span>
        <select class="app-input" [(ngModel)]="filters.success">
          <option value="">All results</option>
          <option value="true">Success</option>
          <option value="false">Failed</option>
        </select>
      </label>
      <label class="field">
        <span>From</span>
        <input class="app-input" type="date" [(ngModel)]="filters.start_date" />
      </label>
      <label class="field">
        <span>To</span>
        <input class="app-input" type="date" [(ngModel)]="filters.end_date" />
      </label>
      <div class="flex items-end gap-2">
        <button class="btn-primary" (click)="applyFilters()">Filter</button>
        <button class="btn-secondary" (click)="resetFilters()">Reset</button>
      </div>
    </section>

    @if (loading) {
      <section class="app-card page-state mt-4">
        <p class="page-state-title">Loading audit logs</p>
        <p class="page-state-text">Fetching latest activity records</p>
      </section>
    }

    @if (!loading && rows.length) {
      <section class="app-card app-table-wrap mt-4">
        <table class="app-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Resource</th>
              <th>Status</th>
              <th>Path</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows; track row.id) {
              <tr>
                <td>{{ row.created_at | date: 'MMM d, y, h:mm a' }}</td>
                <td class="capitalize">{{ row.actor_role || 'system' }}</td>
                <td>{{ row.action }}</td>
                <td>{{ row.resource }}</td>
                <td><span class="status" [attr.data-status]="row.success ? 'completed' : 'failed'">{{ row.success ? 'ok' : 'error' }}</span><span class="ml-2 text-mute">{{ row.status_code }}</span></td>
                <td>{{ row.path }}</td>
              </tr>
            }
          </tbody>
        </table>

        <div class="page-toolbar mt-4">
          <p class="page-toolbar-meta">Page {{ meta.page }} of {{ meta.totalPages }} · {{ meta.total }} total</p>
          <div class="flex gap-2">
            <button class="btn-secondary" (click)="prevPage()" [disabled]="meta.page <= 1">Previous</button>
            <button class="btn-secondary" (click)="nextPage()" [disabled]="meta.page >= meta.totalPages">Next</button>
            <button class="btn-secondary" (click)="exportCsv()">Export CSV</button>
          </div>
        </div>
      </section>
    }

    @if (!loading && !rows.length) {
      <section class="app-card page-state mt-4">
        <p class="page-state-title">No audit logs found</p>
        <p class="page-state-text">Try changing filters or trigger activity in the system</p>
      </section>
    }
  `
})
export class AdminAuditLogsComponent implements OnInit {
  private readonly auditLogsApi = inject(AuditLogsApi);

  loading = false;
  error = '';
  rows: AuditLogRow[] = [];
  meta: PaginationMeta = { page: 1, limit: 20, total: 0, totalPages: 1 };

  filters = {
    actor_role: '',
    action: '',
    resource: '',
    success: '',
    start_date: '',
    end_date: ''
  };

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(page = this.meta.page): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      const response = await this.auditLogsApi.list({
        page,
        limit: this.meta.limit,
        ...this.filters
      });
      this.rows = response.rows;
      this.meta = response.meta;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load audit logs';
    } finally {
      this.loading = false;
    }
  }

  async applyFilters(): Promise<void> {
    await this.load(1);
  }

  async resetFilters(): Promise<void> {
    this.filters = {
      actor_role: '',
      action: '',
      resource: '',
      success: '',
      start_date: '',
      end_date: ''
    };
    await this.load(1);
  }

  async prevPage(): Promise<void> {
    if (this.meta.page > 1) {
      await this.load(this.meta.page - 1);
    }
  }

  async nextPage(): Promise<void> {
    if (this.meta.page < this.meta.totalPages) {
      await this.load(this.meta.page + 1);
    }
  }

  exportCsv(): void {
    const header = ['created_at', 'actor_role', 'action', 'resource', 'resource_id', 'status_code', 'success', 'path'];
    const lines = [
      header.join(','),
      ...this.rows.map((row) => [
        row.created_at,
        row.actor_role || '',
        row.action,
        row.resource,
        row.resource_id || '',
        row.status_code,
        row.success,
        this.escapeCsv(row.path)
      ].join(','))
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-page-${this.meta.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private escapeCsv(value: string): string {
    const normalized = String(value || '').replace(/"/g, '""');
    return `"${normalized}"`;
  }
}
