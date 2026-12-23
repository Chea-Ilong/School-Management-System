import { Component, OnInit, inject } from '@angular/core';

import { AnnouncementsApi } from '../../announcements/data/announcements.api';
import { AnnouncementRow } from '../../announcements/data/announcements.types';

@Component({
  selector: 'app-teacher-announcements',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Announcements</h2>
    <p class="page-subtitle">Messages relevant to teaching staff and shared updates.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    <section class="app-stack mt-4">
      @for (a of announcements; track a) {
<article class="app-card notice-card">
        <h3 class="font-semibold">{{ a.title }}</h3>
        <p class="muted-text mt-1">{{ a.content }}</p>
        <p class="notice-meta">Target: {{ a.target_role || 'all' }}</p>
      </article>
}
    </section>
  `
})
export class TeacherAnnouncementsComponent implements OnInit {
  private readonly announcementsApi = inject(AnnouncementsApi);

  announcements: AnnouncementRow[] = [];
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      const all = await this.announcementsApi.list();
      this.announcements = all.filter((a) => a.target_role === null || a.target_role === 'teacher');
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load announcements';
    }
  }
}
