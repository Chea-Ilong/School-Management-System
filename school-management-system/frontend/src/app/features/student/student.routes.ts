import { Routes } from '@angular/router';

export const studentRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./dashboard/student-dashboard.component').then((m) => m.StudentDashboardComponent) },
  { path: 'my-classes', loadComponent: () => import('./my-classes/student-my-classes.component').then((m) => m.StudentMyClassesComponent) },
  { path: 'my-attendance', loadComponent: () => import('./my-attendance/student-my-attendance.component').then((m) => m.StudentMyAttendanceComponent) },
  { path: 'calendar', loadComponent: () => import('./calendar/student-calendar.component').then((m) => m.StudentCalendarComponent) },
  { path: 'my-assignments', loadComponent: () => import('./my-assignments/student-my-assignments.component').then((m) => m.StudentMyAssignmentsComponent) },
  { path: 'quizzes', loadComponent: () => import('./quizzes/student-quizzes.component').then((m) => m.StudentQuizzesComponent) },
  { path: 'materials', loadComponent: () => import('./materials/student-materials.component').then((m) => m.StudentMaterialsComponent) },
  { path: 'my-grades', loadComponent: () => import('./my-grades/student-my-grades.component').then((m) => m.StudentMyGradesComponent) },
  { path: 'reports', loadComponent: () => import('./reports/student-reports.component').then((m) => m.StudentReportsComponent) },
  { path: 'discussions', loadComponent: () => import('./discussions/student-discussions.component').then((m) => m.StudentDiscussionsComponent) },
  { path: 'announcements', loadComponent: () => import('./announcements/student-announcements.component').then((m) => m.StudentAnnouncementsComponent) }
];
