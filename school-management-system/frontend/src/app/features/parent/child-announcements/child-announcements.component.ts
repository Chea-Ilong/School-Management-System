import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AnnouncementsApi } from '../../announcements/data/announcements.api';
import { ChildAnnouncement } from '../../announcements/data/announcements.types';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';

@Component({
  selector: 'app-child-announcements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="page-title">School & Class Announcements</h2>
    <p class="page-subtitle mb-4">View notifications and announcements relevant to your child.</p>

    <div class="mb-6 bg-brand-surface p-4 rounded border flex items-center gap-4">
      <label class="font-bold text-gray-700">Student:</label>
      <select class="app-input flex-1 max-w-xs" [(ngModel)]="selectedStudentId" (change)="loadData()">
        <option value="" disabled>-- Select a Child --</option>
        @for (s of students; track s) {
<option [value]="s.id">{{ s.users?.full_name || 'Student' }}</option>
}
      </select>
    </div>

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading...</p>
    </section>
}

    @if (!loading && records.length) {
<section class="grid gap-4">
      @for (item of records; track item) {
<div class="app-card bg-brand-surface border-brand-primary/20">
        <h3 class="font-bold text-lg text-brand-primary mb-1">{{ item.title }}</h3>
        <p class="text-xs text-gray-500 mb-3">{{ item.created_at | date:'mediumDate' }} • Target: {{ item.target_role || 'All Roles' }}</p>
        <div class="prose prose-sm max-w-none text-gray-700">{{ item.content }}</div>
      </div>
}
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No announcements found</p>
    </section>
}
  `
})
export class ChildAnnouncementsComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly announcementsApi = inject(AnnouncementsApi);
  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: ChildAnnouncement[] = [];
  loading = false;
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.parentsApi.listMyChildren();
      if (this.students.length > 0) {
        this.selectedStudentId = this.students[0].id;
        await this.loadData();
      }
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load students';
    }
  }

  async loadData() {
    if (!this.selectedStudentId) return;
    try {
      this.loading = true;
      this.error = '';
      this.records = await this.announcementsApi.listForChild(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load announcements';
    } finally {
      this.loading = false;
    }
  }
}
