import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnnouncementsApi } from '../data/announcements.api';
import { ChildAnnouncement } from '../data/announcements.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-announcements',
  standalone: true,
  imports: [CommonModule, ChildPickerComponent],
  template: `
    <h2 class="page-title">School & class announcements</h2>
    <p class="page-subtitle">View notifications and announcements relevant to your child</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading</p>
    </section>
}

    @if (!loading && records.length) {
<section class="grid gap-4">
      @for (item of records; track item) {
<div class="app-card">
        <h3 class="section-title">{{ item.title }}</h3>
        <p class="text-mute">{{ item.created_at | date:'mediumDate' }} · For <span class="capitalize">{{ item.target_role || 'everyone' }}</span></p>
        <div class="mt-3 max-w-[72ch]">{{ item.content }}</div>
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
export class ChildAnnouncementsComponent extends ChildRecordsPage<ChildAnnouncement> {
  private readonly announcementsApi = inject(AnnouncementsApi);
  protected readonly loadErrorMessage = 'Failed to load announcements';

  protected fetchRecords(studentId: string): Promise<ChildAnnouncement[]> {
    return this.announcementsApi.listForChild(studentId);
  }
}
