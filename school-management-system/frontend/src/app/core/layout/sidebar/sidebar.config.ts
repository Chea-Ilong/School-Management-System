import { IconName } from '../../../shared/components/icon/icons';

export type AppRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface SidebarLink {
  label: string;
  path: string;
  icon: IconName;
  exact?: boolean;
}

export interface SidebarGroup {
  title: string;
  links: SidebarLink[];
}

export const SIDEBAR_GROUPS: Record<AppRole, SidebarGroup[]> = {
  admin: [
    {
      title: 'Overview',
      links: [
        { label: 'Dashboard', path: '/admin', icon: 'layout-dashboard', exact: true },
        { label: 'Analytics', path: '/admin/analytics', icon: 'chart-line' }
      ]
    },
    {
      title: 'People',
      links: [
        { label: 'Users', path: '/admin/users', icon: 'users' },
        { label: 'Students', path: '/admin/students', icon: 'graduation-cap' },
        { label: 'Teachers', path: '/admin/teachers', icon: 'presentation' },
        { label: 'Parents', path: '/admin/parents', icon: 'contact' }
      ]
    },
    {
      title: 'Academics',
      links: [
        { label: 'Classes', path: '/admin/classes', icon: 'school' },
        { label: 'Subjects', path: '/admin/subjects', icon: 'book' },
        { label: 'Class subjects', path: '/admin/class-subjects', icon: 'book-user' },
        { label: 'Enrollments', path: '/admin/enrollments', icon: 'clipboard-list' },
        { label: 'Calendar', path: '/admin/calendar', icon: 'calendar-days' },
        { label: 'Reports', path: '/admin/reports', icon: 'file-text' }
      ]
    },
    {
      title: 'Communication',
      links: [
        { label: 'Announcements', path: '/admin/announcements', icon: 'megaphone' },
        { label: 'Messages', path: '/messages', icon: 'message-square' },
        { label: 'Discussions', path: '/admin/discussions', icon: 'messages-square' }
      ]
    },
    {
      title: 'Operations',
      links: [
        { label: 'Billing', path: '/admin/billing', icon: 'receipt' },
        { label: 'Leave requests', path: '/admin/leave-requests', icon: 'calendar-off' },
        { label: 'Asset management', path: '/assets', icon: 'package' },
        { label: 'Audit logs', path: '/admin/audit-logs', icon: 'history' }
      ]
    }
  ],
  teacher: [
    {
      title: 'Overview',
      links: [
        { label: 'Dashboard', path: '/teacher', icon: 'layout-dashboard', exact: true },
        { label: 'Analytics', path: '/teacher/analytics', icon: 'chart-line' }
      ]
    },
    {
      title: 'Teaching',
      links: [
        { label: 'My classes', path: '/teacher/my-classes', icon: 'school' },
        { label: 'Calendar', path: '/teacher/calendar', icon: 'calendar-days' },
        { label: 'Attendance', path: '/teacher/attendance', icon: 'clipboard-check' },
        { label: 'Assignments', path: '/teacher/assignments', icon: 'notebook-pen' },
        { label: 'Quizzes', path: '/teacher/quizzes', icon: 'list-checks' },
        { label: 'Materials', path: '/teacher/materials', icon: 'folder-open' }
      ]
    },
    {
      title: 'Records',
      links: [
        { label: 'Grades', path: '/teacher/grades', icon: 'award' },
        { label: 'Reports', path: '/teacher/reports', icon: 'file-text' },
        { label: 'Leave requests', path: '/teacher/leave-requests', icon: 'calendar-off' }
      ]
    },
    {
      title: 'Communication',
      links: [
        { label: 'Announcements', path: '/teacher/announcements', icon: 'megaphone' },
        { label: 'Messages', path: '/messages', icon: 'message-square' },
        { label: 'Discussions', path: '/teacher/discussions', icon: 'messages-square' }
      ]
    }
  ],
  student: [
    {
      title: 'Overview',
      links: [
        { label: 'Dashboard', path: '/student', icon: 'layout-dashboard', exact: true },
        { label: 'Calendar', path: '/student/calendar', icon: 'calendar-days' }
      ]
    },
    {
      title: 'Learning',
      links: [
        { label: 'My classes', path: '/student/my-classes', icon: 'school' },
        { label: 'My assignments', path: '/student/my-assignments', icon: 'notebook-pen' },
        { label: 'Quizzes', path: '/student/quizzes', icon: 'list-checks' },
        { label: 'Materials', path: '/student/materials', icon: 'folder-open' }
      ]
    },
    {
      title: 'Records',
      links: [
        { label: 'My attendance', path: '/student/my-attendance', icon: 'clipboard-check' },
        { label: 'My grades', path: '/student/my-grades', icon: 'award' },
        { label: 'Reports', path: '/student/reports', icon: 'file-text' }
      ]
    },
    {
      title: 'Communication',
      links: [
        { label: 'Announcements', path: '/student/announcements', icon: 'megaphone' },
        { label: 'Messages', path: '/messages', icon: 'message-square' },
        { label: 'Discussions', path: '/student/discussions', icon: 'messages-square' }
      ]
    }
  ],
  parent: [
    {
      title: 'Family',
      links: [
        { label: 'Dashboard', path: '/parent', icon: 'layout-dashboard', exact: true },
        { label: 'Financials', path: '/parent/financials', icon: 'receipt' },
        { label: 'Leave request', path: '/parent/leave-request', icon: 'calendar-off' }
      ]
    },
    {
      title: 'Child academics',
      links: [
        { label: 'Attendance', path: '/parent/attendance', icon: 'clipboard-check' },
        { label: 'Grades', path: '/parent/grades', icon: 'award' },
        { label: 'Report cards', path: '/parent/report-cards', icon: 'file-text' },
        { label: 'Assignments', path: '/parent/assignments', icon: 'notebook-pen' },
        { label: 'Materials', path: '/parent/materials', icon: 'folder-open' },
        { label: 'Quizzes', path: '/parent/quizzes', icon: 'list-checks' },
        { label: 'Timetable', path: '/parent/timetable', icon: 'clock' }
      ]
    },
    {
      title: 'School',
      links: [
        { label: 'Announcements', path: '/parent/announcements', icon: 'megaphone' },
        { label: 'Calendar', path: '/parent/calendar', icon: 'calendar-days' },
        { label: 'Messages', path: '/messages', icon: 'message-square' }
      ]
    }
  ]
};
