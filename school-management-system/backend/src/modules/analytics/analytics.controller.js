import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { success } from '../../shared/utils/apiResponse.js';
import { HttpError } from '../../shared/utils/httpError.js';
import { accessService } from '../../shared/access/access.service.js';

const parseFilters = (query) => ({
  classId: query.class_id || null,
  subjectId: query.subject_id || null,
  startDate: query.start_date || null,
  endDate: query.end_date || null
});

const toMonth = (value) => String(value).slice(0, 7);

const toMonthFilter = (dateValue) => (dateValue ? String(dateValue).slice(0, 7) : null);

const buildDateRange = (query, dateColumn, filters) => {
  let next = query;
  if (filters.startDate) {
    next = next.gte(dateColumn, filters.startDate);
  }
  if (filters.endDate) {
    next = next.lte(dateColumn, filters.endDate);
  }
  return next;
};

const getClassIdsBySubject = async (subjectId, allowedClassIds = null) => {
  if (!subjectId) return null;
  let query = supabaseAdmin
    .from('class_subjects')
    .select('class_id')
    .eq('subject_id', subjectId);

  if (allowedClassIds?.length) {
    query = query.in('class_id', allowedClassIds);
  }

  const { data, error } = await query;

  if (error) {
    throw new HttpError(400, error.message);
  }

  return [...new Set((data || []).map((item) => item.class_id).filter(Boolean))];
};

const getClassSubjectIds = async ({ classId, subjectId }, allowedClassIds = null) => {
  let query = supabaseAdmin.from('class_subjects').select('id');
  if (classId) {
    query = query.eq('class_id', classId);
  }
  if (subjectId) {
    query = query.eq('subject_id', subjectId);
  }
  if (allowedClassIds?.length) {
    query = query.in('class_id', allowedClassIds);
  }

  const { data, error } = await query;
  if (error) {
    throw new HttpError(400, error.message);
  }

  return (data || []).map((item) => item.id);
};

const getTeacherScope = async (req) => {
  if (req.appUser?.role !== 'teacher') {
    return null;
  }

  const teacher = await accessService.getTeacherProfile(req.appUser);
  const classIds = await accessService.getTeacherClassIds(teacher.id);
  return classIds;
};

const getScopedClassIds = async (req, filters) => {
  const teacherClassIds = await getTeacherScope(req);

  if (!teacherClassIds) {
    if (filters.classId) {
      return [filters.classId];
    }

    if (filters.subjectId) {
      return (await getClassIdsBySubject(filters.subjectId)) || [];
    }

    return null;
  }

  if (!teacherClassIds.length) {
    return [];
  }

  if (filters.classId) {
    return teacherClassIds.includes(filters.classId) ? [filters.classId] : [];
  }

  if (filters.subjectId) {
    const classIds = (await getClassIdsBySubject(filters.subjectId, teacherClassIds)) || [];
    return classIds;
  }

  return teacherClassIds;
};

const applyClassScope = (query, scopedClassIds, column = 'class_id') => {
  if (scopedClassIds === null) {
    return query;
  }

  if (!scopedClassIds.length) {
    return query.in(column, ['00000000-0000-0000-0000-000000000000']);
  }

  return query.in(column, scopedClassIds);
};

const toIsoDate = (value) => value.toISOString().slice(0, 10);

const countAttendanceRows = async ({ filters, scopedClassIds, status = null, dateEq = null, dateGte = null, dateLte = null }) => {
  let query = supabaseAdmin.from('attendance').select('*', { count: 'exact', head: true });

  query = applyClassScope(query, scopedClassIds);
  query = buildDateRange(query, 'date', filters);

  if (status) {
    query = query.eq('status', status);
  }
  if (dateEq) {
    query = query.eq('date', dateEq);
  }
  if (dateGte) {
    query = query.gte('date', dateGte);
  }
  if (dateLte) {
    query = query.lte('date', dateLte);
  }

  const { count, error } = await query;
  if (error) {
    throw new HttpError(400, error.message);
  }

  return count || 0;
};

export const analyticsController = {
  getAttendanceTrends: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      let query = supabaseAdmin.from('attendance').select('status, date');

      query = applyClassScope(query, scopedClassIds);

      query = buildDateRange(query, 'date', filters);

      const { data, error } = await query;
      if (error) throw new HttpError(400, error.message);
      
      const trends = data.reduce((acc, curr) => {
        acc[curr.date] = acc[curr.date] || { present: 0, absent: 0, late: 0 };
        if (curr.status === 'present') acc[curr.date].present++;
        if (curr.status === 'absent') acc[curr.date].absent++;
        if (curr.status === 'late') acc[curr.date].late++;
        return acc;
      }, {});
      
      return success(res, trends, 'Attendance trends fetched successfully');
    } catch (err) {
      next(err);
    }
  },

  getGradeDistributions: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      if (scopedClassIds !== null && !scopedClassIds.length) {
        return success(res, { A: 0, B: 0, C: 0, D: 0, F: 0 }, 'Grade distributions fetched successfully');
      }

      let query = supabaseAdmin
        .from('grades')
        .select('score, created_at, assignments!inner(class_subject_id)');

      const classSubjectIds = await getClassSubjectIds(filters, scopedClassIds);
      if ((filters.classId || filters.subjectId) && !classSubjectIds.length) {
        return success(res, { A: 0, B: 0, C: 0, D: 0, F: 0 }, 'Grade distributions fetched successfully');
      }
      if (classSubjectIds.length) {
        query = query.in('assignments.class_subject_id', classSubjectIds);
      }

      query = buildDateRange(query, 'created_at', filters);

      const { data, error } = await query;
      if (error) throw new HttpError(400, error.message);
      
      const distribution = { A: 0, B: 0, C: 0, D: 0, F: 0 };
      (data || []).forEach((g) => {
        const rawScore = Number(g.score);
        const percent = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, rawScore)) : 0;
        if (percent >= 90) distribution.A++;
        else if (percent >= 80) distribution.B++;
        else if (percent >= 70) distribution.C++;
        else if (percent >= 60) distribution.D++;
        else distribution.F++;
      });

      return success(res, distribution, 'Grade distributions fetched successfully');
    } catch (err) {
      next(err);
    }
  },

  getMonthlyRevenue: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const monthStart = toMonthFilter(filters.startDate);
      const monthEnd = toMonthFilter(filters.endDate);

      let query = supabaseAdmin.from('analytics_monthly_revenue').select('month, total_amount');
      if (monthStart) {
        query = query.gte('month', monthStart);
      }
      if (monthEnd) {
        query = query.lte('month', monthEnd);
      }

      const { data, error } = await query.order('month', { ascending: true });
      if (error) throw new HttpError(400, error.message);
      
      const revenue = (data || []).reduce((acc, curr) => {
        acc[curr.month] = Number(curr.total_amount || 0);
        return acc;
      }, {});

      return success(res, revenue, 'Monthly revenue fetched successfully');
    } catch (err) {
      next(err);
    }
  },

  getEnrollmentTrends: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      const monthStart = toMonthFilter(filters.startDate);
      const monthEnd = toMonthFilter(filters.endDate);
      let query = supabaseAdmin.from('analytics_enrollment_monthly').select('class_id, month, total_enrollments');

      query = applyClassScope(query, scopedClassIds, 'class_id');
      if (monthStart) {
        query = query.gte('month', monthStart);
      }
      if (monthEnd) {
        query = query.lte('month', monthEnd);
      }

      const { data, error } = await query;
      if (error) throw new HttpError(400, error.message);

      const enrollmentTrends = (data || []).reduce((acc, row) => {
        acc[row.month] = (acc[row.month] || 0) + Number(row.total_enrollments || 0);
        return acc;
      }, {});

      return success(res, enrollmentTrends, 'Enrollment trends fetched successfully');
    } catch (err) {
      next(err);
    }
  },

  getAssignmentCompletion: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      if (scopedClassIds !== null && !scopedClassIds.length) {
        return success(res, { assigned: 0, submitted: 0, completion_rate: 0 }, 'Assignment completion fetched successfully');
      }

      const classSubjectIds = await getClassSubjectIds(filters, scopedClassIds);
      if ((filters.classId || filters.subjectId) && !classSubjectIds.length) {
        return success(res, { assigned: 0, submitted: 0, completion_rate: 0 }, 'Assignment completion fetched successfully');
      }

      let assignmentQuery = supabaseAdmin.from('assignments').select('id, due_date, created_at, class_subject_id');
      if (classSubjectIds.length) {
        assignmentQuery = assignmentQuery.in('class_subject_id', classSubjectIds);
      }
      assignmentQuery = buildDateRange(assignmentQuery, 'created_at', filters);

      const { data: assignments, error: assignmentError } = await assignmentQuery;
      if (assignmentError) throw new HttpError(400, assignmentError.message);

      const assignmentIds = (assignments || []).map((item) => item.id);
      if (!assignmentIds.length) {
        return success(res, { assigned: 0, submitted: 0, completion_rate: 0 }, 'Assignment completion fetched successfully');
      }

      let submissionQuery = supabaseAdmin.from('submissions').select('id, assignment_id, submitted_at').in('assignment_id', assignmentIds);
      submissionQuery = buildDateRange(submissionQuery, 'submitted_at', filters);

      const { data: submissions, error: submissionError } = await submissionQuery;
      if (submissionError) throw new HttpError(400, submissionError.message);

      const assigned = assignmentIds.length;
      const submittedAssignmentIds = new Set((submissions || []).map((item) => item.assignment_id));
      const submitted = submittedAssignmentIds.size;
      const completionRate = assigned ? Number(((submitted / assigned) * 100).toFixed(2)) : 0;

      return success(
        res,
        {
          assigned,
          submitted,
          completion_rate: completionRate
        },
        'Assignment completion fetched successfully'
      );
    } catch (err) {
      next(err);
    }
  },

  getQuizPerformance: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      if (scopedClassIds !== null && !scopedClassIds.length) {
        return success(res, { avg_score: 0, attempts: 0, pass_rate: 0 }, 'Quiz performance fetched successfully');
      }

      const classSubjectIds = await getClassSubjectIds(filters, scopedClassIds);
      if ((filters.classId || filters.subjectId) && !classSubjectIds.length) {
        return success(res, { avg_score: 0, attempts: 0, pass_rate: 0 }, 'Quiz performance fetched successfully');
      }

      let quizQuery = supabaseAdmin.from('quizzes').select('id, due_date, created_at, class_subject_id');
      if (classSubjectIds.length) {
        quizQuery = quizQuery.in('class_subject_id', classSubjectIds);
      }
      quizQuery = buildDateRange(quizQuery, 'created_at', filters);

      const { data: quizzes, error: quizError } = await quizQuery;
      if (quizError) throw new HttpError(400, quizError.message);

      const quizIds = (quizzes || []).map((item) => item.id);
      if (!quizIds.length) {
        return success(res, { avg_score: 0, attempts: 0, pass_rate: 0 }, 'Quiz performance fetched successfully');
      }

      let attemptQuery = supabaseAdmin.from('quiz_attempts').select('score, submitted_at').in('quiz_id', quizIds);
      attemptQuery = buildDateRange(attemptQuery, 'submitted_at', filters);

      const { data: attempts, error: attemptError } = await attemptQuery;
      if (attemptError) throw new HttpError(400, attemptError.message);

      const rows = attempts || [];
      const attemptsCount = rows.length;
      const totalScore = rows.reduce((sum, row) => sum + Number(row.score || 0), 0);
      const passCount = rows.filter((row) => Number(row.score || 0) >= 50).length;

      return success(
        res,
        {
          avg_score: attemptsCount ? Number((totalScore / attemptsCount).toFixed(2)) : 0,
          attempts: attemptsCount,
          pass_rate: attemptsCount ? Number(((passCount / attemptsCount) * 100).toFixed(2)) : 0
        },
        'Quiz performance fetched successfully'
      );
    } catch (err) {
      next(err);
    }
  },

  getTopPerformingStudents: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      if (scopedClassIds !== null && !scopedClassIds.length) {
        return success(res, [], 'Top performing students fetched successfully');
      }

      const classSubjectIds = await getClassSubjectIds(filters, scopedClassIds);
      if ((filters.classId || filters.subjectId) && !classSubjectIds.length) {
        return success(res, [], 'Top performing students fetched successfully');
      }

      let query = supabaseAdmin
        .from('grades')
        .select('score, student_id, created_at, assignments!inner(class_subject_id)');

      if (classSubjectIds.length) {
        query = query.in('assignments.class_subject_id', classSubjectIds);
      }

      query = buildDateRange(query, 'created_at', filters);

      const { data, error } = await query;
      if (error) throw new HttpError(400, error.message);

      const stats = (data || []).reduce((acc, row) => {
        const studentId = row.student_id;
        if (!acc[studentId]) {
          acc[studentId] = { total: 0, count: 0 };
        }
        acc[studentId].total += Number(row.score || 0);
        acc[studentId].count += 1;
        return acc;
      }, {});

      const studentIds = Object.keys(stats);
      if (!studentIds.length) {
        return success(res, [], 'Top performing students fetched successfully');
      }

      const { data: students, error: studentsError } = await supabaseAdmin
        .from('students')
        .select('id, student_code, users!inner(full_name)')
        .in('id', studentIds);

      if (studentsError) throw new HttpError(400, studentsError.message);

      const leaderboard = (students || [])
        .map((student) => {
          const aggregate = stats[student.id];
          const avg = aggregate.count ? Number((aggregate.total / aggregate.count).toFixed(2)) : 0;
          return {
            student_id: student.id,
            student_code: student.student_code,
            full_name: student.users?.full_name || student.student_code,
            avg_score: avg,
            graded_items: aggregate.count
          };
        })
        .sort((a, b) => b.avg_score - a.avg_score)
        .slice(0, 10);

      return success(res, leaderboard, 'Top performing students fetched successfully');
    } catch (err) {
      next(err);
    }
  },

  getAttendanceSummary: async (req, res, next) => {
    try {
      const filters = parseFilters(req.query);
      const scopedClassIds = await getScopedClassIds(req, filters);
      const todayKey = toIsoDate(new Date());
      const weeklyCutoffDate = new Date();
      weeklyCutoffDate.setDate(weeklyCutoffDate.getDate() - 6);
      const weeklyCutoff = toIsoDate(weeklyCutoffDate);

      const [total, present, todayTotal, todayPresent, weeklyTotal, weeklyPresent] = await Promise.all([
        countAttendanceRows({ filters, scopedClassIds }),
        countAttendanceRows({ filters, scopedClassIds, status: 'present' }),
        countAttendanceRows({ filters, scopedClassIds, dateEq: todayKey }),
        countAttendanceRows({ filters, scopedClassIds, status: 'present', dateEq: todayKey }),
        countAttendanceRows({ filters, scopedClassIds, dateGte: weeklyCutoff }),
        countAttendanceRows({ filters, scopedClassIds, status: 'present', dateGte: weeklyCutoff })
      ]);

      return success(
        res,
        {
          today_attendance_rate: todayTotal ? Number(((todayPresent / todayTotal) * 100).toFixed(2)) : 0,
          weekly_attendance_rate: weeklyTotal ? Number(((weeklyPresent / weeklyTotal) * 100).toFixed(2)) : 0,
          overall_attendance_rate: total ? Number(((present / total) * 100).toFixed(2)) : 0,
          records_today: todayTotal,
          records_week: weeklyTotal
        },
        'Attendance summary fetched successfully'
      );
    } catch (err) {
      next(err);
    }
  }
};