import { Routes } from '@angular/router';

export const studentRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('../features/dashboard/student/student-dashboard.component').then((m) => m.StudentDashboardComponent) },
  { path: 'my-classes', loadComponent: () => import('../features/classes/student/student-my-classes.component').then((m) => m.StudentMyClassesComponent) },
  { path: 'my-attendance', loadComponent: () => import('../features/attendance/student/student-my-attendance.component').then((m) => m.StudentMyAttendanceComponent) },
  { path: 'calendar', loadComponent: () => import('../features/calendar/student/student-calendar.component').then((m) => m.StudentCalendarComponent) },
  { path: 'my-assignments', loadComponent: () => import('../features/assignments/student/student-my-assignments.component').then((m) => m.StudentMyAssignmentsComponent) },
  { path: 'quizzes', loadComponent: () => import('../features/quizzes/student/student-quizzes.component').then((m) => m.StudentQuizzesComponent) },
  { path: 'materials', loadComponent: () => import('../features/materials/student/student-materials.component').then((m) => m.StudentMaterialsComponent) },
  { path: 'my-grades', loadComponent: () => import('../features/grades/student/student-my-grades.component').then((m) => m.StudentMyGradesComponent) },
  { path: 'reports', loadComponent: () => import('../features/report-cards/student/student-reports.component').then((m) => m.StudentReportsComponent) },
  { path: 'discussions', loadComponent: () => import('../features/discussions/student/student-discussions.component').then((m) => m.StudentDiscussionsComponent) },
  { path: 'announcements', loadComponent: () => import('../features/announcements/student/student-announcements.component').then((m) => m.StudentAnnouncementsComponent) }
];
