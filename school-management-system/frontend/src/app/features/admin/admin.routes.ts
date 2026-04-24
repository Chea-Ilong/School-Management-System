import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent) },
  { path: 'users', loadComponent: () => import('./users/admin-users.component').then((m) => m.AdminUsersComponent) },
  { path: 'students', loadComponent: () => import('./students/admin-students.component').then((m) => m.AdminStudentsComponent) },
  { path: 'teachers', loadComponent: () => import('./teachers/admin-teachers.component').then((m) => m.AdminTeachersComponent) },
  { path: 'classes', loadComponent: () => import('./classes/admin-classes.component').then((m) => m.AdminClassesComponent) },
  { path: 'parents', loadComponent: () => import('./parents/admin-parents.component').then((m) => m.AdminParentsComponent) },
  { path: 'subjects', loadComponent: () => import('./subjects/admin-subjects.component').then((m) => m.AdminSubjectsComponent) },
  { path: 'enrollments', loadComponent: () => import('./enrollments/admin-enrollments.component').then((m) => m.AdminEnrollmentsComponent) },
  { path: 'class-subjects', loadComponent: () => import('./class-subjects/admin-class-subjects.component').then((m) => m.AdminClassSubjectsComponent) },
  { path: 'announcements', loadComponent: () => import('./announcements/admin-announcements.component').then((m) => m.AdminAnnouncementsComponent) },
  { path: 'calendar', loadComponent: () => import('./calendar/admin-calendar.component').then((m) => m.AdminCalendarComponent) },
  { path: 'reports', loadComponent: () => import('./reports/admin-reports.component').then((m) => m.AdminReportsComponent) },
  { path: 'discussions', loadComponent: () => import('./discussions/admin-discussions.component').then((m) => m.AdminDiscussionsComponent) },
  { path: 'billing', loadComponent: () => import('../billing/admin-financials/admin-financials.component').then((m) => m.AdminFinancialsComponent) },
  { path: 'audit-logs', loadComponent: () => import('./audit-logs/admin-audit-logs.component').then((m) => m.AdminAuditLogsComponent) },
  { path: 'analytics', loadComponent: () => import('../../analytics/analytics-dashboard/analytics-dashboard.component').then((m) => m.AnalyticsDashboardComponent) },
  { path: 'leave-requests', loadComponent: () => import('../leaves/components/leave-queue/leave-queue.component').then((m) => m.LeaveQueueComponent) }
];
