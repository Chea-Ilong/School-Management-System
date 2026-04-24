import { Routes } from '@angular/router';

export const teacherRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./dashboard/teacher-dashboard.component').then((m) => m.TeacherDashboardComponent) },
  { path: 'my-classes', loadComponent: () => import('./my-classes/teacher-my-classes.component').then((m) => m.TeacherMyClassesComponent) },
  { path: 'attendance', loadComponent: () => import('./attendance/teacher-attendance.component').then((m) => m.TeacherAttendanceComponent) },
  { path: 'calendar', loadComponent: () => import('./calendar/teacher-calendar.component').then((m) => m.TeacherCalendarComponent) },
  { path: 'assignments', loadComponent: () => import('./assignments/teacher-assignments.component').then((m) => m.TeacherAssignmentsComponent) },
  { path: 'quizzes', loadComponent: () => import('./quizzes/teacher-quizzes.component').then((m) => m.TeacherQuizzesComponent) },
  { path: 'materials', loadComponent: () => import('./materials/teacher-materials.component').then((m) => m.TeacherMaterialsComponent) },
  { path: 'grades', loadComponent: () => import('./grades/teacher-grades.component').then((m) => m.TeacherGradesComponent) },
  { path: 'reports', loadComponent: () => import('./reports/teacher-reports.component').then((m) => m.TeacherReportsComponent) },
  { path: 'analytics', loadComponent: () => import('../../analytics/analytics-dashboard/analytics-dashboard.component').then((m) => m.AnalyticsDashboardComponent) },
  { path: 'leave-requests', loadComponent: () => import('../leaves/components/leave-queue/leave-queue.component').then((m) => m.LeaveQueueComponent) },
  { path: 'discussions', loadComponent: () => import('./discussions/teacher-discussions.component').then((m) => m.TeacherDiscussionsComponent) },
  { path: 'announcements', loadComponent: () => import('./announcements/teacher-announcements.component').then((m) => m.TeacherAnnouncementsComponent) }
];
