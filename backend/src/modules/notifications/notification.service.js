import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const dedupe = (ids = []) => [...new Set(ids.filter(Boolean))];

const insertNotifications = async (userIds, payload) => {
  const uniqueUserIds = dedupe(userIds);
  if (!uniqueUserIds.length) return;

  const rows = uniqueUserIds.map((userId) => ({
    user_id: userId,
    title: payload.title,
    message: payload.message,
    type: payload.type,
    link: payload.link || null,
    is_read: false
  }));

  const { error } = await supabaseAdmin.from('notifications').insert(rows);
  if (error) throw error;
};

const getUserIds = async (table, column, ids) => {
  const wanted = dedupe(ids);
  if (!wanted.length) return [];

  const { data, error } = await supabaseAdmin.from(table).select('user_id').in(column, wanted);
  if (error) throw error;
  return (data || []).map((row) => row.user_id);
};

const getColumn = async (table, column, filterColumn, values) => {
  const wanted = dedupe(values);
  if (!wanted.length) return [];

  const { data, error } = await supabaseAdmin.from(table).select(column).in(filterColumn, wanted);
  if (error) throw error;
  return (data || []).map((row) => row[column]);
};

const getStudentUserIds = (studentIds) => getUserIds('students', 'id', studentIds);

const getParentUserIds = async (studentIds) =>
  getUserIds('parents', 'id', await getColumn('student_parents', 'parent_id', 'student_id', studentIds));

const getClassStudentIds = (classId) => getColumn('enrollments', 'student_id', 'class_id', [classId]);

// Pages live under a path per role, so each role gets its own link.
const notifyByRole = async (userIdsByRole, links, payload) => {
  await Promise.all(
    Object.entries(userIdsByRole).map(([role, userIds]) => insertNotifications(userIds, { ...payload, link: links[role] }))
  );
};

const notifyFamilies = async (studentIds, links, payload) => {
  const [student, parent] = await Promise.all([getStudentUserIds(studentIds), getParentUserIds(studentIds)]);
  await notifyByRole({ student, parent }, links, payload);
};

// Must match who can read the announcement: see isAnnouncementVisible and the parent portal.
const getAnnouncementAudience = async ({ class_id: classId, target_role: targetRole }) => {
  if (classId && targetRole !== 'admin') {
    const studentIds = await getClassStudentIds(classId);
    const audience = {
      student: () => getStudentUserIds(studentIds),
      parent: () => getParentUserIds(studentIds),
      teacher: async () => getUserIds('teachers', 'id', await getColumn('class_subjects', 'teacher_id', 'class_id', [classId]))
    };
    const roles = targetRole ? [targetRole] : Object.keys(audience);
    return Object.fromEntries(await Promise.all(roles.map(async (role) => [role, await audience[role]()])));
  }

  let query = supabaseAdmin.from('users').select('id, role');
  if (targetRole) query = query.eq('role', targetRole);
  const { data: users, error } = await query;
  if (error) throw error;

  return (users || []).reduce((byRole, user) => {
    (byRole[user.role] ||= []).push(user.id);
    return byRole;
  }, {});
};

export const notificationService = {
  async notifyGradePosted(grade) {
    await notifyFamilies([grade.student_id], { student: '/student/my-grades', parent: '/parent/grades' }, {
      title: 'New grade posted',
      message: 'A new grade has been posted.',
      type: 'academic'
    });
  },

  async notifyAttendanceAbsent(attendance) {
    if (attendance.status !== 'absent') return;

    await notifyFamilies([attendance.student_id], { student: '/student/my-attendance', parent: '/parent/attendance' }, {
      title: 'Attendance alert',
      message: 'A student was marked absent today.',
      type: 'attendance'
    });
  },

  async notifyAnnouncementCreated(announcement) {
    const links = {
      admin: '/admin/announcements',
      teacher: '/teacher/announcements',
      student: '/student/announcements',
      parent: '/parent/announcements'
    };

    await notifyByRole(await getAnnouncementAudience(announcement), links, {
      title: 'New announcement',
      message: announcement.title || 'A new announcement has been posted.',
      type: 'system'
    });
  },

  async notifyAssignmentCreated(assignment) {
    const [classId] = await getColumn('class_subjects', 'class_id', 'id', [assignment.class_subject_id]);
    if (!classId) return;

    await notifyFamilies(
      await getClassStudentIds(classId),
      { student: '/student/my-assignments', parent: '/parent/assignments' },
      {
        title: 'New Assignment',
        message: `A new assignment "${assignment.title}" has been posted.`,
        type: 'academic'
      }
    );
  },

  async notifyLeaveRequested(leaveRequest) {
    // notify admins
    const { data: admins } = await supabaseAdmin.from('users').select('id').eq('role', 'admin');
    if (!admins?.length) return;

    await insertNotifications(admins.map(a => a.id), {
      title: 'Leave Request Created',
      message: `A new leave request was submitted by user ID ${leaveRequest.user_id}.`,
      type: 'system',
      link: '/admin/leave-requests'
    });
  },

  async notifyMessageSent(message) {
    // notify recipient
    await insertNotifications([message.receiver_id], {
      title: 'New Message',
      message: 'You have received a new message.',
      type: 'system',
      link: '/messages'
    });
  },

  async notifyReportCardCreated(reportCard) {
    await notifyFamilies([reportCard.student_id], { student: '/student/reports', parent: '/parent/report-cards' }, {
      title: 'Report Card Published',
      message: 'A new report card has been published.',
      type: 'academic'
    });
  }
};
