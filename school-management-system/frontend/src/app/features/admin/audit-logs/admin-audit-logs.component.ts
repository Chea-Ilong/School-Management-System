import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaginationMeta } from '../../../core/services/feature-api';
import { AuditLogsApi } from '../../audit-logs/data/audit-logs.api';
import { AuditLogRow } from '../../audit-logs/data/audit-logs.types';

@Component({
  selector: 'app-admin-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="page-title">Audit Logs</h2>
    <p class="page-subtitle">Review tracked mutations and security-sensitive actions.</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }

    <section class="app-card mt-4 grid gap-3 md:grid-cols-7">
      <select class="app-input" [(ngModel)]="filters.actor_role">
        <option value="">All Roles</option>
        <option value="admin">Admin</option>
        <option value="teacher">Teacher</option>
        <option value="student">Student</option>
        <option value="parent">Parent</option>
      </select>

      <select class="app-input" [(ngModel)]="filters.action">
        <option value="">All Actions</option>
        <option value="POST">POST</option>
        <option value="PUT">PUT</option>
        <option value="PATCH">PATCH</option>
        <option value="DELETE">DELETE</option>
      </select>

      <input class="app-input" [(ngModel)]="filters.resource" placeholder="Resource (e.g. users)" />

      <select class="app-input" [(ngModel)]="filters.success">
        <option value="">All Results</option>
        <option value="true">Success</option>
        <option value="false">Failed</option>
      </select>

      <input class="app-input" type="date" [(ngModel)]="filters.start_date" />
      <input class="app-input" type="date" [(ngModel)]="filters.end_date" />

      <div class="flex gap-2">
        <button class="btn-primary" (click)="applyFilters()">Filter</button>
        <button class="btn-secondary" (click)="resetFilters()">Reset</button>
      </div>
    </section>

    @if (loading) {
      <section class="app-card page-state mt-4">
        <p class="page-state-title">Loading audit logs</p>
        <p class="page-state-text">Fetching latest activity records.</p>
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
                <td>{{ row.created_at | date: 'medium' }}</td>
                <td>{{ row.actor_role || 'system' }}</td>
                <td>{{ row.action }}</td>
                <td>{{ row.resource }}</td>
                <td>{{ row.status_code }} · {{ row.success ? 'ok' : 'error' }}</td>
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
        <p class="page-state-text">Try changing filters or trigger activity in the system.</p>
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
