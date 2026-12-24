import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('../features/dashboard/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent) },
  { path: 'users', loadComponent: () => import('../features/users/admin/admin-users.component').then((m) => m.AdminUsersComponent) },
  { path: 'students', loadComponent: () => import('../features/students/admin/admin-students.component').then((m) => m.AdminStudentsComponent) },
  { path: 'teachers', loadComponent: () => import('../features/teachers/admin/admin-teachers.component').then((m) => m.AdminTeachersComponent) },
  { path: 'classes', loadComponent: () => import('../features/classes/admin/admin-classes.component').then((m) => m.AdminClassesComponent) },
  { path: 'parents', loadComponent: () => import('../features/parents/admin/admin-parents.component').then((m) => m.AdminParentsComponent) },
  { path: 'subjects', loadComponent: () => import('../features/subjects/admin/admin-subjects.component').then((m) => m.AdminSubjectsComponent) },
  { path: 'enrollments', loadComponent: () => import('../features/enrollments/admin/admin-enrollments.component').then((m) => m.AdminEnrollmentsComponent) },
  { path: 'class-subjects', loadComponent: () => import('../features/class-subjects/admin/admin-class-subjects.component').then((m) => m.AdminClassSubjectsComponent) },
  { path: 'announcements', loadComponent: () => import('../features/announcements/admin/admin-announcements.component').then((m) => m.AdminAnnouncementsComponent) },
  { path: 'calendar', loadComponent: () => import('../features/calendar/admin/admin-calendar.component').then((m) => m.AdminCalendarComponent) },
  { path: 'reports', loadComponent: () => import('../features/report-cards/admin/admin-reports.component').then((m) => m.AdminReportsComponent) },
  { path: 'discussions', loadComponent: () => import('../features/discussions/admin/admin-discussions.component').then((m) => m.AdminDiscussionsComponent) },
  { path: 'billing', loadComponent: () => import('../features/billing/admin/admin-financials.component').then((m) => m.AdminFinancialsComponent) },
  { path: 'audit-logs', loadComponent: () => import('../features/audit-logs/admin/admin-audit-logs.component').then((m) => m.AdminAuditLogsComponent) },
  { path: 'analytics', loadComponent: () => import('../features/analytics/analytics-dashboard/analytics-dashboard.component').then((m) => m.AnalyticsDashboardComponent) },
  { path: 'leave-requests', loadComponent: () => import('../features/leaves/components/leave-queue/leave-queue.component').then((m) => m.LeaveQueueComponent) }
];
