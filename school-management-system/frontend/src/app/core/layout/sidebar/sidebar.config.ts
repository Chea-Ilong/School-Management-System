export type AppRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface SidebarLink {
  label: string;
  path: string;
  exact?: boolean;
}

export interface SidebarGroup {
  title: string;
  links: SidebarLink[];
}

export const SIDEBAR_GROUPS: Record<AppRole, SidebarGroup[]> = {
  admin: [
    {
      title: 'Admin',
      links: [
        { label: 'Dashboard', path: '/admin', exact: true },
        { label: 'Analytics', path: '/admin/analytics' },
        { label: 'Users', path: '/admin/users' },
        { label: 'Students', path: '/admin/students' },
        { label: 'Teachers', path: '/admin/teachers' },
        { label: 'Parents', path: '/admin/parents' },
        { label: 'Classes', path: '/admin/classes' },
        { label: 'Subjects', path: '/admin/subjects' },
        { label: 'Enrollments', path: '/admin/enrollments' },
        { label: 'Class Subjects', path: '/admin/class-subjects' },
        { label: 'Announcements', path: '/admin/announcements' },
        { label: 'Messages', path: '/messages' },
        { label: 'Calendar', path: '/admin/calendar' },
        { label: 'Reports', path: '/admin/reports' },
        { label: 'Audit Logs', path: '/admin/audit-logs' },
        { label: 'Discussions', path: '/admin/discussions' },
        { label: 'Billing', path: '/admin/billing' },
        { label: 'Leave Requests', path: '/admin/leave-requests' },
        { label: 'Asset Management', path: '/assets' }
      ]
    }
  ],
  teacher: [
    {
      title: 'Teacher',
      links: [
        { label: 'Dashboard', path: '/teacher', exact: true },
        { label: 'My Classes', path: '/teacher/my-classes' },
        { label: 'Attendance', path: '/teacher/attendance' },
        { label: 'Calendar', path: '/teacher/calendar' },
        { label: 'Assignments', path: '/teacher/assignments' },
        { label: 'Quizzes', path: '/teacher/quizzes' },
        { label: 'Materials', path: '/teacher/materials' },
        { label: 'Grades', path: '/teacher/grades' },
        { label: 'Reports', path: '/teacher/reports' },
        { label: 'Analytics', path: '/teacher/analytics' },
        { label: 'Leave Requests', path: '/teacher/leave-requests' },
        { label: 'Discussions', path: '/teacher/discussions' },
        { label: 'Announcements', path: '/teacher/announcements' },
        { label: 'Messages', path: '/messages' }
      ]
    }
  ],
  student: [
    {
      title: 'Student',
      links: [
        { label: 'Dashboard', path: '/student', exact: true },
        { label: 'My Classes', path: '/student/my-classes' },
        { label: 'My Attendance', path: '/student/my-attendance' },
        { label: 'Calendar', path: '/student/calendar' },
        { label: 'My Assignments', path: '/student/my-assignments' },
        { label: 'Quizzes', path: '/student/quizzes' },
        { label: 'Materials', path: '/student/materials' },
        { label: 'My Grades', path: '/student/my-grades' },
        { label: 'Reports', path: '/student/reports' },
        { label: 'Discussions', path: '/student/discussions' },
        { label: 'Announcements', path: '/student/announcements' },
        { label: 'Messages', path: '/messages' }
      ]
    }
  ],
  parent: [
    {
      title: 'Parent',
      links: [
        { label: 'Dashboard', path: '/parent', exact: true },
        { label: 'Financials', path: '/parent/financials' },
        { label: 'Leave Request', path: '/parent/leave-request' }
      ]
    },
    {
      title: 'Child Academics',
      links: [
        { label: 'Attendance', path: '/parent/attendance' },
        { label: 'Grades', path: '/parent/grades' },
        { label: 'Report Cards', path: '/parent/report-cards' },
        { label: 'Assignments', path: '/parent/assignments' },
        { label: 'Materials', path: '/parent/materials' },
        { label: 'Quizzes', path: '/parent/quizzes' },
        { label: 'Timetable', path: '/parent/timetable' }
      ]
    },
    {
      title: 'School',
      links: [
        { label: 'Announcements', path: '/parent/announcements' },
        { label: 'Calendar', path: '/parent/calendar' },
        { label: 'Messages', path: '/messages' }
      ]
    }
  ]
};