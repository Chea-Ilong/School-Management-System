import { Component, OnInit, inject } from '@angular/core';

import { AnnouncementRow, StudentApiService } from '../services/student-api.service';

@Component({
  selector: 'app-student-announcements',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Announcements</h2>
    <p class="page-subtitle">Notices shared with students and campus-wide updates.</p>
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
export class StudentAnnouncementsComponent implements OnInit {
  private readonly api = inject(StudentApiService);

  announcements: AnnouncementRow[] = [];
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      const all = await this.api.listAnnouncements();
      this.announcements = all.filter((a) => a.target_role === null || a.target_role === 'student');
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load announcements';
    }
  }
}
