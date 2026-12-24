import { Routes } from '@angular/router';

export const parentRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('../features/dashboard/parent/parent-dashboard.component').then((m) => m.ParentDashboardComponent)
  },
  {
    path: 'financials',
    loadComponent: () => import('../features/billing/parent/parent-financials.component').then((m) => m.ParentFinancialsComponent)
  },
  {
    path: 'leave-request',
    loadComponent: () => import('../features/leaves/components/leave-form/leave-form.component').then((m) => m.LeaveFormComponent)
  },
  {
    path: 'attendance',
    loadComponent: () => import('../features/attendance/parent/child-attendance.component').then((m) => m.ChildAttendanceComponent)
  },
  {
    path: 'grades',
    loadComponent: () => import('../features/grades/parent/child-grades.component').then((m) => m.ChildGradesComponent)
  },
  {
    path: 'report-cards',
    loadComponent: () => import('../features/report-cards/parent/child-report-cards.component').then((m) => m.ChildReportCardsComponent)
  },
  {
    path: 'assignments',
    loadComponent: () => import('../features/assignments/parent/child-assignments.component').then((m) => m.ChildAssignmentsComponent)
  },
  {
    path: 'materials',
    loadComponent: () => import('../features/materials/parent/child-materials.component').then((m) => m.ChildMaterialsComponent)
  },
  {
    path: 'quizzes',
    loadComponent: () => import('../features/quizzes/parent/child-quizzes.component').then((m) => m.ChildQuizzesComponent)
  },
  {
    path: 'timetable',
    loadComponent: () => import('../features/calendar/parent/child-timetable.component').then((m) => m.ChildTimetableComponent)
  },
  {
    path: 'announcements',
    loadComponent: () => import('../features/announcements/parent/child-announcements.component').then((m) => m.ChildAnnouncementsComponent)
  },
  {
    path: 'calendar',
    loadComponent: () => import('../features/calendar/parent/child-calendar.component').then((m) => m.ChildCalendarComponent)
  }
];
