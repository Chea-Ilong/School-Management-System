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

const getParentUserIdsByStudentId = async (studentId) => {
  const { data: links, error: linksError } = await supabaseAdmin
    .from('student_parents')
    .select('parent_id')
    .eq('student_id', studentId);

  if (linksError) throw linksError;
  if (!links?.length) return [];

  const parentIds = links.map((item) => item.parent_id);

  const { data: parents, error: parentError } = await supabaseAdmin
    .from('parents')
    .select('user_id')
    .in('id', parentIds);

  if (parentError) throw parentError;
  return (parents || []).map((item) => item.user_id);
};

const getStudentUserId = async (studentId) => {
  const { data, error } = await supabaseAdmin
    .from('students')
    .select('user_id')
    .eq('id', studentId)
    .single();
  if (error) throw error;
  return data?.user_id || null;
};

const getStudentUserIds = async (studentIds) => {
  const ids = dedupe(studentIds);
  if (!ids.length) return [];

  const { data, error } = await supabaseAdmin
    .from('students')
    .select('id, user_id')
    .in('id', ids);

  if (error) throw error;
  return data || [];
};

const getParentUserIdsByStudentIds = async (studentIds) => {
  const ids = dedupe(studentIds);
  if (!ids.length) return [];

  const { data: links, error: linksError } = await supabaseAdmin
    .from('student_parents')
    .select('parent_id')
    .in('student_id', ids);

  if (linksError) throw linksError;
  if (!links?.length) return [];

  const parentIds = dedupe(links.map((item) => item.parent_id));
  if (!parentIds.length) return [];

  const { data: parents, error: parentError } = await supabaseAdmin
    .from('parents')
    .select('user_id')
    .in('id', parentIds);

  if (parentError) throw parentError;
  return (parents || []).map((item) => item.user_id);
};

export const notificationService = {
  async createForUsers(userIds, payload) {
    await insertNotifications(userIds, payload);
  },

  async notifyGradePosted(grade) {
    const studentUserId = await getStudentUserId(grade.student_id);
    const parentUserIds = await getParentUserIdsByStudentId(grade.student_id);

    await insertNotifications([studentUserId, ...parentUserIds], {
      title: 'New grade posted',
      message: 'A new grade has been posted.',
      type: 'academic',
      link: '/student/my-grades'
    });
  },

  async notifyAttendanceAbsent(attendance) {
    if (attendance.status !== 'absent') return;

    const studentUserId = await getStudentUserId(attendance.student_id);
    const parentUserIds = await getParentUserIdsByStudentId(attendance.student_id);

    await insertNotifications([studentUserId, ...parentUserIds], {
      title: 'Attendance alert',
      message: 'A student was marked absent today.',
      type: 'attendance',
      link: '/student/my-attendance'
    });
  },

  async notifyAnnouncementCreated(announcement) {
    let query = supabaseAdmin.from('users').select('id');

    if (announcement.target_role) {
      query = query.eq('role', announcement.target_role);
    }

    const { data: users, error } = await query;
    if (error) throw error;

    await insertNotifications((users || []).map((item) => item.id), {
      title: 'New announcement',
      message: announcement.title || 'A new announcement has been posted.',
      type: 'system',
      link: '/announcements'
    });
  },

  async notifyAssignmentCreated(assignment) {
    // get class id
    const { data: classSubject } = await supabaseAdmin
      .from('class_subjects')
      .select('class_id')
      .eq('id', assignment.class_subject_id)
      .single();

    if (!classSubject?.class_id) return;

    // get enrollments
    const { data: enrollments } = await supabaseAdmin
      .from('enrollments')
      .select('student_id')
      .eq('class_id', classSubject.class_id);

    if (!enrollments?.length) return;

    const studentIds = dedupe(enrollments.map(e => e.student_id));
    const [studentUsers, parentUserIds] = await Promise.all([
      getStudentUserIds(studentIds),
      getParentUserIdsByStudentIds(studentIds)
    ]);

    const userIdsToNotify = [
      ...studentUsers.map((row) => row.user_id),
      ...parentUserIds
    ];

    await insertNotifications(userIdsToNotify, {
      title: 'New Assignment',
      message: `A new assignment "${assignment.title}" has been posted.`,
      type: 'academic',
      link: '/student/my-assignments'
    });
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
    const sUid = await getStudentUserId(reportCard.student_id);
    const pUids = await getParentUserIdsByStudentId(reportCard.student_id);
    const toNotify = [];
    if (sUid) toNotify.push(sUid);
    toNotify.push(...pUids);

    if (!toNotify.length) return;

    await insertNotifications(toNotify, {
      title: 'Report Card Published',
      message: 'A new report card has been published.',
      type: 'academic',
      link: '/student/reports'
    });
  }
};
