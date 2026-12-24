import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { assertQuerySucceeded } from '../../shared/utils/httpError.js';

const NO_MATCH_ID = '00000000-0000-0000-0000-000000000000';

// scopedClassIds: null means unrestricted, an empty list must match nothing.
const applyClassScope = (query, scopedClassIds) => {
  if (scopedClassIds === null) return query;
  return query.in('class_id', scopedClassIds.length ? scopedClassIds : [NO_MATCH_ID]);
};

const applyDateRange = (query, column, { startDate, endDate }) => {
  let next = query;
  if (startDate) next = next.gte(column, startDate);
  if (endDate) next = next.lte(column, endDate);
  return next;
};

const applyMonthRange = (query, { startDate, endDate }) =>
  applyDateRange(query, 'month', {
    startDate: startDate ? String(startDate).slice(0, 7) : null,
    endDate: endDate ? String(endDate).slice(0, 7) : null
  });

const fetchRows = async (query) => {
  const { data, error } = await query;
  assertQuerySucceeded(error);
  return data || [];
};

export const analyticsModel = {
  async getClassIdsBySubject(subjectId, allowedClassIds = null) {
    let query = supabaseAdmin.from('class_subjects').select('class_id').eq('subject_id', subjectId);
    if (allowedClassIds?.length) query = query.in('class_id', allowedClassIds);

    const rows = await fetchRows(query);
    return [...new Set(rows.map((row) => row.class_id).filter(Boolean))];
  },

  async getClassSubjectIds({ classId, subjectId }, allowedClassIds = null) {
    let query = supabaseAdmin.from('class_subjects').select('id');
    if (classId) query = query.eq('class_id', classId);
    if (subjectId) query = query.eq('subject_id', subjectId);
    if (allowedClassIds?.length) query = query.in('class_id', allowedClassIds);

    return (await fetchRows(query)).map((row) => row.id);
  },

  async countAttendance({ filters, scopedClassIds, status = null, dateEq = null, dateGte = null }) {
    let query = supabaseAdmin.from('attendance').select('*', { count: 'exact', head: true });
    query = applyDateRange(applyClassScope(query, scopedClassIds), 'date', filters);
    if (status) query = query.eq('status', status);
    if (dateEq) query = query.eq('date', dateEq);
    if (dateGte) query = query.gte('date', dateGte);

    const { count, error } = await query;
    assertQuerySucceeded(error);
    return count || 0;
  },

  getAttendance(filters, scopedClassIds) {
    const query = applyClassScope(supabaseAdmin.from('attendance').select('status, date'), scopedClassIds);
    return fetchRows(applyDateRange(query, 'date', filters));
  },

  getGrades(filters, classSubjectIds, columns) {
    let query = supabaseAdmin.from('grades').select(`${columns}, created_at, assignments!inner(class_subject_id)`);
    if (classSubjectIds.length) query = query.in('assignments.class_subject_id', classSubjectIds);
    return fetchRows(applyDateRange(query, 'created_at', filters));
  },

  getMonthlyRevenue(filters) {
    const query = supabaseAdmin.from('analytics_monthly_revenue').select('month, total_amount');
    return fetchRows(applyMonthRange(query, filters).order('month', { ascending: true }));
  },

  getMonthlyEnrollments(filters, scopedClassIds) {
    const query = supabaseAdmin.from('analytics_enrollment_monthly').select('class_id, month, total_enrollments');
    return fetchRows(applyMonthRange(applyClassScope(query, scopedClassIds), filters));
  },

  // table is 'assignments' or 'quizzes': both hang off class_subject_id the same way.
  async getCourseworkIds(table, filters, classSubjectIds) {
    let query = supabaseAdmin.from(table).select('id, due_date, created_at, class_subject_id');
    if (classSubjectIds.length) query = query.in('class_subject_id', classSubjectIds);
    return (await fetchRows(applyDateRange(query, 'created_at', filters))).map((row) => row.id);
  },

  getSubmissions(filters, assignmentIds) {
    const query = supabaseAdmin
      .from('submissions')
      .select('id, assignment_id, submitted_at')
      .in('assignment_id', assignmentIds);
    return fetchRows(applyDateRange(query, 'submitted_at', filters));
  },

  getQuizAttempts(filters, quizIds) {
    const query = supabaseAdmin.from('quiz_attempts').select('score, max_score, submitted_at').in('quiz_id', quizIds);
    return fetchRows(applyDateRange(query, 'submitted_at', filters));
  },

  getStudentNames(studentIds) {
    return fetchRows(
      supabaseAdmin.from('students').select('id, student_code, users!inner(full_name)').in('id', studentIds)
    );
  }
};
