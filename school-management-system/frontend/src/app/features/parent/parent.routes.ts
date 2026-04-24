import { Routes } from '@angular/router';

export const parentRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./parent-dashboard.component').then((m) => m.ParentDashboardComponent)
  },
  {
    path: 'financials',
    loadComponent: () => import('../billing/parent-financials/parent-financials.component').then((m) => m.ParentFinancialsComponent)
  },
  {
    path: 'leave-request',
    loadComponent: () => import('../leaves/components/leave-form/leave-form.component').then((m) => m.LeaveFormComponent)
  },
  {
    path: 'attendance',
    loadComponent: () => import('./child-attendance/child-attendance.component').then((m) => m.ChildAttendanceComponent)
  },
  {
    path: 'grades',
    loadComponent: () => import('./child-grades/child-grades.component').then((m) => m.ChildGradesComponent)
  },
  {
    path: 'report-cards',
    loadComponent: () => import('./child-report-cards/child-report-cards.component').then((m) => m.ChildReportCardsComponent)
  },
  {
    path: 'assignments',
    loadComponent: () => import('./child-assignments/child-assignments.component').then((m) => m.ChildAssignmentsComponent)
  },
  {
    path: 'materials',
    loadComponent: () => import('./child-materials/child-materials.component').then((m) => m.ChildMaterialsComponent)
  },
  {
    path: 'quizzes',
    loadComponent: () => import('./child-quizzes/child-quizzes.component').then((m) => m.ChildQuizzesComponent)
  },
  {
    path: 'timetable',
    loadComponent: () => import('./child-timetable/child-timetable.component').then((m) => m.ChildTimetableComponent)
  },
  {
    path: 'announcements',
    loadComponent: () => import('./child-announcements/child-announcements.component').then((m) => m.ChildAnnouncementsComponent)
  },
  {
    path: 'calendar',
    loadComponent: () => import('./child-calendar/child-calendar.component').then((m) => m.ChildCalendarComponent)
  }
];
