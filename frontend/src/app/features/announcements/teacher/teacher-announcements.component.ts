import { Component, OnInit, inject } from '@angular/core';

import { AnnouncementsApi } from '../data/announcements.api';
import { AnnouncementRow } from '../data/announcements.types';

@Component({
  selector: 'app-teacher-announcements',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Announcements</h2>
    <p class="page-subtitle">Messages relevant to teaching staff and shared updates</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    <section class="app-stack mt-4">
      @for (a of announcements; track a) {
<article class="app-card">
        <h3 class="section-title">{{ a.title }}</h3>
        <p class="mt-2 max-w-[72ch]">{{ a.content }}</p>
        <p class="notice-meta">For <span class="capitalize">{{ a.target_role || 'everyone' }}</span></p>
      </article>
} @empty {
@if (loaded) {
<p class="app-card page-state page-state-title">No announcements yet</p>
}
}
    </section>
  `
})
export class TeacherAnnouncementsComponent implements OnInit {
  private readonly announcementsApi = inject(AnnouncementsApi);

  announcements: AnnouncementRow[] = [];
  error = '';
  loaded = false;

  async ngOnInit(): Promise<void> {
    try {
      const all = await this.announcementsApi.list();
      this.loaded = true;
      this.announcements = all.filter((a) => a.target_role === null || a.target_role === 'teacher');
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load announcements';
    }
  }
}
