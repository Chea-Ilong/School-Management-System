import { Routes } from '@angular/router';

export const teacherRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('../features/dashboard/teacher/teacher-dashboard.component').then((m) => m.TeacherDashboardComponent) },
  { path: 'my-classes', loadComponent: () => import('../features/classes/teacher/teacher-my-classes.component').then((m) => m.TeacherMyClassesComponent) },
  { path: 'attendance', loadComponent: () => import('../features/attendance/teacher/teacher-attendance.component').then((m) => m.TeacherAttendanceComponent) },
  { path: 'calendar', loadComponent: () => import('../features/calendar/teacher/teacher-calendar.component').then((m) => m.TeacherCalendarComponent) },
  { path: 'assignments', loadComponent: () => import('../features/assignments/teacher/teacher-assignments.component').then((m) => m.TeacherAssignmentsComponent) },
  { path: 'quizzes', loadComponent: () => import('../features/quizzes/teacher/teacher-quizzes.component').then((m) => m.TeacherQuizzesComponent) },
  { path: 'materials', loadComponent: () => import('../features/materials/teacher/teacher-materials.component').then((m) => m.TeacherMaterialsComponent) },
  { path: 'grades', loadComponent: () => import('../features/grades/teacher/teacher-grades.component').then((m) => m.TeacherGradesComponent) },
  { path: 'reports', loadComponent: () => import('../features/report-cards/teacher/teacher-reports.component').then((m) => m.TeacherReportsComponent) },
  { path: 'analytics', loadComponent: () => import('../features/analytics/analytics-dashboard/analytics-dashboard.component').then((m) => m.AnalyticsDashboardComponent) },
  { path: 'leave-requests', loadComponent: () => import('../features/leaves/components/leave-queue/leave-queue.component').then((m) => m.LeaveQueueComponent) },
  { path: 'discussions', loadComponent: () => import('../features/discussions/teacher/teacher-discussions.component').then((m) => m.TeacherDiscussionsComponent) },
  { path: 'announcements', loadComponent: () => import('../features/announcements/teacher/teacher-announcements.component').then((m) => m.TeacherAnnouncementsComponent) }
];
