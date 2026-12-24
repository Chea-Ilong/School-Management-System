import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { analyticsModel } from './analytics.model.js';

const parseFilters = (query) => ({
  classId: query.class_id || null,
  subjectId: query.subject_id || null,
  startDate: query.start_date || null,
  endDate: query.end_date || null
});

const toIsoDate = (value) => value.toISOString().slice(0, 10);

const round = (value) => Number(value.toFixed(2));
const percentage = (part, total) => (total ? round((part / total) * 100) : 0);

// Null means unrestricted (an admin with no filter); a list confines every query to
// those classes, and an empty list means the caller may see nothing.
const getScopedClassIds = async (appUser, { classId, subjectId }) => {
  if (appUser?.role !== 'teacher') {
    if (classId) return [classId];
    return subjectId ? analyticsModel.getClassIdsBySubject(subjectId) : null;
  }

  const teacher = await accessService.getTeacherProfile(appUser);
  const teacherClassIds = await accessService.getTeacherClassIds(teacher.id);

  if (!teacherClassIds.length) return [];
  if (classId) return teacherClassIds.includes(classId) ? [classId] : [];
  return subjectId ? analyticsModel.getClassIdsBySubject(subjectId, teacherClassIds) : teacherClassIds;
};

// The class subjects a coursework metric covers, or null when nothing can match.
const getScopedClassSubjectIds = async (appUser, filters) => {
  const scopedClassIds = await getScopedClassIds(appUser, filters);
  if (scopedClassIds !== null && !scopedClassIds.length) return null;

  const classSubjectIds = await analyticsModel.getClassSubjectIds(filters, scopedClassIds);
  const isFiltered = filters.classId || filters.subjectId;
  return isFiltered && !classSubjectIds.length ? null : classSubjectIds;
};

const toLetter = (score) => {
  const rawScore = Number(score);
  const percent = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, rawScore)) : 0;
  if (percent >= 90) return 'A';
  if (percent >= 80) return 'B';
  if (percent >= 70) return 'C';
  if (percent >= 60) return 'D';
  return 'F';
};

// Every endpoint here parses the same filters, computes one payload and wraps it.
const metric = (message, compute) => async (req, res, next) => {
  try {
    return success(res, await compute(parseFilters(req.query), req.appUser), message);
  } catch (error) {
    return next(error);
  }
};

export const analyticsController = {
  getAttendanceTrends: metric('Attendance trends fetched successfully', async (filters, appUser) => {
    const rows = await analyticsModel.getAttendance(filters, await getScopedClassIds(appUser, filters));

    return rows.reduce((trends, { date, status }) => {
      trends[date] = trends[date] || { present: 0, absent: 0, late: 0 };
      if (['present', 'absent', 'late'].includes(status)) trends[date][status] += 1;
      return trends;
    }, {});
  }),

  getGradeDistributions: metric('Grade distributions fetched successfully', async (filters, appUser) => {
    const distribution = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    const classSubjectIds = await getScopedClassSubjectIds(appUser, filters);
    if (!classSubjectIds) return distribution;

    const grades = await analyticsModel.getGrades(filters, classSubjectIds, 'score');
    grades.forEach((grade) => {
      distribution[toLetter(grade.score)] += 1;
    });
    return distribution;
  }),

  getMonthlyRevenue: metric('Monthly revenue fetched successfully', async (filters) => {
    const rows = await analyticsModel.getMonthlyRevenue(filters);
    return Object.fromEntries(rows.map((row) => [row.month, Number(row.total_amount || 0)]));
  }),

  getEnrollmentTrends: metric('Enrollment trends fetched successfully', async (filters, appUser) => {
    const rows = await analyticsModel.getMonthlyEnrollments(filters, await getScopedClassIds(appUser, filters));

    return rows.reduce((trends, row) => {
      trends[row.month] = (trends[row.month] || 0) + Number(row.total_enrollments || 0);
      return trends;
    }, {});
  }),

  getAssignmentCompletion: metric('Assignment completion fetched successfully', async (filters, appUser) => {
    const empty = { assigned: 0, submitted: 0, completion_rate: 0 };
    const classSubjectIds = await getScopedClassSubjectIds(appUser, filters);
    if (!classSubjectIds) return empty;

    const assignmentIds = await analyticsModel.getCourseworkIds('assignments', filters, classSubjectIds);
    if (!assignmentIds.length) return empty;

    const submissions = await analyticsModel.getSubmissions(filters, assignmentIds);
    const assigned = assignmentIds.length;
    const submitted = new Set(submissions.map((row) => row.assignment_id)).size;
    return { assigned, submitted, completion_rate: percentage(submitted, assigned) };
  }),

  getQuizPerformance: metric('Quiz performance fetched successfully', async (filters, appUser) => {
    const empty = { avg_score: 0, attempts: 0, pass_rate: 0 };
    const classSubjectIds = await getScopedClassSubjectIds(appUser, filters);
    if (!classSubjectIds) return empty;

    const quizIds = await analyticsModel.getCourseworkIds('quizzes', filters, classSubjectIds);
    if (!quizIds.length) return empty;

    const scores = (await analyticsModel.getQuizAttempts(filters, quizIds)).map((row) =>
      percentage(Number(row.score || 0), Number(row.max_score || 0))
    );
    if (!scores.length) return empty;

    const total = scores.reduce((sum, score) => sum + score, 0);
    return {
      avg_score: round(total / scores.length),
      attempts: scores.length,
      pass_rate: percentage(scores.filter((score) => score >= 50).length, scores.length)
    };
  }),

  getTopPerformingStudents: metric('Top performing students fetched successfully', async (filters, appUser) => {
    const classSubjectIds = await getScopedClassSubjectIds(appUser, filters);
    if (!classSubjectIds) return [];

    const grades = await analyticsModel.getGrades(filters, classSubjectIds, 'score, student_id');
    const stats = grades.reduce((acc, row) => {
      acc[row.student_id] = acc[row.student_id] || { total: 0, count: 0 };
      acc[row.student_id].total += Number(row.score || 0);
      acc[row.student_id].count += 1;
      return acc;
    }, {});

    const studentIds = Object.keys(stats);
    if (!studentIds.length) return [];

    const students = await analyticsModel.getStudentNames(studentIds);
    return students
      .map((student) => {
        const { total, count } = stats[student.id];
        return {
          student_id: student.id,
          student_code: student.student_code,
          full_name: student.users?.full_name || student.student_code,
          avg_score: round(total / count),
          graded_items: count
        };
      })
      .sort((a, b) => b.avg_score - a.avg_score)
      .slice(0, 10);
  }),

  getAttendanceSummary: metric('Attendance summary fetched successfully', async (filters, appUser) => {
    const scopedClassIds = await getScopedClassIds(appUser, filters);
    const today = toIsoDate(new Date());
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    const dateGte = toIsoDate(weekStart);

    const count = (conditions) => analyticsModel.countAttendance({ filters, scopedClassIds, ...conditions });
    const [total, present, todayTotal, todayPresent, weeklyTotal, weeklyPresent] = await Promise.all([
      count({}),
      count({ status: 'present' }),
      count({ dateEq: today }),
      count({ status: 'present', dateEq: today }),
      count({ dateGte }),
      count({ status: 'present', dateGte })
    ]);

    return {
      today_attendance_rate: percentage(todayPresent, todayTotal),
      weekly_attendance_rate: percentage(weeklyPresent, weeklyTotal),
      overall_attendance_rate: percentage(present, total),
      records_today: todayTotal,
      records_week: weeklyTotal
    };
  })
};
