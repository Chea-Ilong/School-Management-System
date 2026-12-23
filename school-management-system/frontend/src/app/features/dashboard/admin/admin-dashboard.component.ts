import { Component, OnInit, inject } from '@angular/core';

import { AnnouncementsApi } from '../../announcements/data/announcements.api';
import { AnnouncementRow } from '../../announcements/data/announcements.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { StudentsApi } from '../../students/data/students.api';
import { StudentRow } from '../../students/data/students.types';
import { TeachersApi } from '../../teachers/data/teachers.api';
import { UsersApi } from '../../users/data/users.api';
import { UserRow } from '../../users/data/users.types';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Admin Dashboard</h2>
    <p class="page-subtitle">Monitor school operations and recent activity at a glance.</p>

    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (loading) {
    <section class="app-card page-state">
      <p class="page-state-title">Loading operations overview</p>
      <p class="page-state-text">Collecting people, classes, and announcement activity.</p>
    </section>
    }

    @if (!loading && !error) {
    <div class="mt-4 grid gap-4 md:grid-cols-4">
      <article class="app-kpi"><p class="app-kpi-label">Students</p><p class="app-kpi-value">{{ studentsCount }}</p><p class="app-kpi-note">{{ unlinkedStudentUsers }} student users still need profiles</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Teachers</p><p class="app-kpi-value">{{ teachersCount }}</p><p class="app-kpi-note">{{ unlinkedTeacherUsers }} teacher users still need profiles</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Classes</p><p class="app-kpi-value">{{ classesCount }}</p><p class="app-kpi-note">{{ classesCount ? 'Schedules are configured' : 'Create the first class' }}</p></article>
      <article class="app-kpi"><p class="app-kpi-label">Announcements</p><p class="app-kpi-value">{{ announcementsCount }}</p><p class="app-kpi-note">{{ recentAnnouncements.length }} recent items shown below</p></article>
    </div>
    }

    @if (!loading && !error) {
    <div class="mt-6 grid gap-4 md:grid-cols-2">
      <section class="app-card">
        <h3 class="font-semibold">Recent Students</h3>
        @if (recentStudents.length) {
        <ul class="app-list">
          @for (s of recentStudents; track s.id) {
            <li>{{ s.student_code }} - {{ s.user_id }}</li>
          }
        </ul>
        }
        @else {
        <p class="page-toolbar-meta">No student profiles have been created yet.</p>
        }
      </section>
      <section class="app-card">
        <h3 class="font-semibold">Recent Announcements</h3>
        @if (recentAnnouncements.length) {
        <ul class="app-list">
          @for (a of recentAnnouncements; track a.id) {
            <li>{{ a.title }} - {{ a.target_role || 'all' }}</li>
          }
        </ul>
        }
        @else {
        <p class="page-toolbar-meta">No announcements have been published yet.</p>
        }
      </section>
    </div>
    }
  `
})
export class AdminDashboardComponent implements OnInit {
  private readonly studentsApi = inject(StudentsApi);
  private readonly teachersApi = inject(TeachersApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly announcementsApi = inject(AnnouncementsApi);
  private readonly usersApi = inject(UsersApi);

  studentsCount = 0;
  teachersCount = 0;
  classesCount = 0;
  announcementsCount = 0;
  recentStudents: StudentRow[] = [];
  recentAnnouncements: AnnouncementRow[] = [];
  unlinkedStudentUsers = 0;
  unlinkedTeacherUsers = 0;
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const [students, teachers, classes, announcements, users] = await Promise.all([
        this.studentsApi.list(),
        this.teachersApi.list(),
        this.classesApi.list(),
        this.announcementsApi.list(),
        this.usersApi.list()
      ]);

      this.studentsCount = students.length;
      this.teachersCount = teachers.length;
      this.classesCount = classes.length;
      this.announcementsCount = announcements.length;
      this.recentStudents = students.slice(0, 5);
      this.recentAnnouncements = announcements.slice(0, 5);
      this.unlinkedStudentUsers = this.countUnlinkedUsers(users, students.map((row) => row.user_id), 'student');
      this.unlinkedTeacherUsers = this.countUnlinkedUsers(users, teachers.map((row) => row.user_id), 'teacher');
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load dashboard';
    } finally {
      this.loading = false;
    }
  }

  private countUnlinkedUsers(users: UserRow[], linkedUserIds: string[], role: UserRow['role']): number {
    const linked = new Set(linkedUserIds);
    return users.filter((user) => user.role === role && !linked.has(user.id)).length;
  }
}
