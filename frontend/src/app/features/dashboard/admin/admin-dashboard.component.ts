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
    <h2 class="page-title">Admin dashboard</h2>
    <p class="page-subtitle">Monitor school operations and recent activity at a glance</p>

    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (loading) {
    <section class="app-card page-state">
      <p class="page-state-title">Loading operations overview</p>
      <p class="page-state-text">Collecting people, classes, and announcement activity</p>
    </section>
    }

    @if (!loading && !error) {
    <div class="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <article class="app-kpi">
        <p class="app-kpi-label">Students</p>
        <p class="app-kpi-value">{{ studentsCount }}</p>
        @if (unlinkedStudentUsers) { <p class="app-kpi-note">{{ unlinkedStudentUsers }} without a profile</p> }
      </article>
      <article class="app-kpi">
        <p class="app-kpi-label">Teachers</p>
        <p class="app-kpi-value">{{ teachersCount }}</p>
        @if (unlinkedTeacherUsers) { <p class="app-kpi-note">{{ unlinkedTeacherUsers }} without a profile</p> }
      </article>
      <article class="app-kpi">
        <p class="app-kpi-label">Classes</p>
        <p class="app-kpi-value">{{ classesCount }}</p>
        @if (!classesCount) { <p class="app-kpi-note">Create the first class</p> }
      </article>
      <article class="app-kpi">
        <p class="app-kpi-label">Announcements</p>
        <p class="app-kpi-value">{{ announcementsCount }}</p>
      </article>
    </div>

    <div class="mt-4 grid gap-4 md:grid-cols-2">
      <section class="app-card">
        <h3 class="section-title">Recent students</h3>
        <ul class="app-list">
          @for (s of recentStudents; track s.id) {
            <li class="app-row"><span class="font-medium">{{ userName(s.user_id) }}</span><span class="text-mute">{{ s.student_code }}</span></li>
          } @empty {
            <li class="text-mute">No student profiles yet</li>
          }
        </ul>
      </section>
      <section class="app-card">
        <h3 class="section-title">Recent announcements</h3>
        <ul class="app-list">
          @for (a of recentAnnouncements; track a.id) {
            <li class="app-row"><span class="font-medium">{{ a.title }}</span><span class="capitalize text-mute">{{ a.target_role ? a.target_role + 's' : 'Everyone' }}</span></li>
          } @empty {
            <li class="text-mute">No announcements yet</li>
          }
        </ul>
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
  private users: UserRow[] = [];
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

      this.users = users;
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

  userName(userId: string): string {
    return this.users.find((user) => user.id === userId)?.full_name || 'Unnamed student';
  }

  private countUnlinkedUsers(users: UserRow[], linkedUserIds: string[], role: UserRow['role']): number {
    const linked = new Set(linkedUserIds);
    return users.filter((user) => user.role === role && !linked.has(user.id)).length;
  }
}
