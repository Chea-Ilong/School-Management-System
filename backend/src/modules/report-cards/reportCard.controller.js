import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { mapPaginatedRows } from '../../shared/utils/pagination.js';
import { assignmentModel } from '../assignments/assignment.model.js';
import { attendanceModel } from '../attendance/attendance.model.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { gradeModel } from '../grades/grade.model.js';
import { quizAttemptModel } from '../quizzes/quizAttempt.model.js';
import { quizModel } from '../quizzes/quiz.model.js';
import { reportCardEntryModel } from './reportCardEntry.model.js';
import { reportCardModel } from './reportCard.model.js';
import { createHttpError } from '../../shared/utils/httpError.js';
import { notificationService } from '../notifications/notification.service.js';

const average = (values) => {
  const filtered = values.filter((value) => Number.isFinite(value));
  if (!filtered.length) return null;
  return Number((filtered.reduce((sum, value) => sum + value, 0) / filtered.length).toFixed(2));
};

const letterGradeForScore = (score) => {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
};

const remarkForScore = (score) => {
  if (score >= 90) return 'Excellent performance';
  if (score >= 80) return 'Strong performance';
  if (score >= 70) return 'Satisfactory progress';
  if (score >= 60) return 'Needs reinforcement';
  return 'At risk; intervention recommended';
};

const latestAttemptByQuizId = (attempts = []) => {
  const map = new Map();

  for (const attempt of attempts) {
    const current = map.get(attempt.quiz_id);
    if (!current || Number(attempt.attempt_number || 0) > Number(current.attempt_number || 0)) {
      map.set(attempt.quiz_id, attempt);
    }
  }

  return map;
};

const hydrateReportCards = async (cards) => {
  const entries = await reportCardEntryModel.getByReportCardIds(cards.map((card) => card.id));
  return cards.map((card) => ({
    ...card,
    entries: entries.filter((entry) => entry.report_card_id === card.id)
  }));
};

const buildReportCardEntries = async (studentId, classId) => {
  const classSubjects = await classSubjectModel.getByClassIds([classId]);
  const assignments = await assignmentModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
  const grades = await gradeModel.getByStudentId(studentId);
  const quizzes = await quizModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
  const attempts = await quizAttemptModel.getByStudentId(studentId);
  const attendanceRows = (await attendanceModel.getByStudentId(studentId)).filter((row) => row.class_id === classId);

  const gradeByAssignment = new Map(grades.map((grade) => [grade.assignment_id, grade]));
  const latestAttempts = latestAttemptByQuizId(attempts);

  const entries = classSubjects.map((classSubject) => {
    const classAssignments = assignments.filter((assignment) => assignment.class_subject_id === classSubject.id);
    const courseworkAverage = average(
      classAssignments
        .map((assignment) => gradeByAssignment.get(assignment.id))
        .filter(Boolean)
        .map((grade) => Number(grade.score))
    );

    const classQuizzes = quizzes.filter((quiz) => quiz.class_subject_id === classSubject.id);
    const quizAverage = average(
      classQuizzes
        .map((quiz) => latestAttempts.get(quiz.id))
        .filter(Boolean)
        .map((attempt) => {
          const maxScore = Number(attempt.max_score || 0);
          if (!maxScore) return null;
          return Number(((Number(attempt.score || 0) / maxScore) * 100).toFixed(2));
        })
    );

    const overallScore = courseworkAverage !== null && quizAverage !== null
      ? Number((courseworkAverage * 0.6 + quizAverage * 0.4).toFixed(2))
      : courseworkAverage ?? quizAverage ?? 0;

    return {
      class_subject_id: classSubject.id,
      coursework_average: courseworkAverage,
      quiz_average: quizAverage,
      overall_score: overallScore,
      letter_grade: letterGradeForScore(overallScore),
      remarks: remarkForScore(overallScore)
    };
  });

  const overallAverage = average(entries.map((entry) => entry.overall_score)) || 0;
  const attendanceRate = attendanceRows.length
    ? Number((((attendanceRows.filter((row) => row.status === 'present').length + attendanceRows.filter((row) => row.status === 'late').length * 0.5) / attendanceRows.length) * 100).toFixed(2))
    : null;

  return { entries, overallAverage, attendanceRate };
};

export const reportCardController = {
  list: async (req, res, next) => {
    try {
      let cards = [];

      if (req.appUser.role === 'admin') {
        cards = await reportCardModel.getAll(req.query);
      } else if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classIds = await accessService.getTeacherClassIds(teacher.id);
        cards = await reportCardModel.getByClassIds(classIds);
      } else {
        const student = await accessService.getStudentProfile(req.appUser);
        cards = await reportCardModel.getByStudentId(student.id, 'published');
      }

      return success(res, await mapPaginatedRows(cards, hydrateReportCards));
    } catch (error) {
      return next(error);
    }
  },

  generate: async (req, res, next) => {
    try {
      await accessService.ensureAppUserCanAccessStudent(req.appUser, req.body.student_id);
      await accessService.ensureStudentBelongsToClass(req.body.student_id, req.body.class_id);

      const computed = await buildReportCardEntries(req.body.student_id, req.body.class_id);
      const existing = await reportCardModel.getByNaturalKey(
        req.body.student_id,
        req.body.class_id,
        req.body.term_label,
        req.body.academic_year
      );

      const payload = {
        student_id: req.body.student_id,
        class_id: req.body.class_id,
        term_label: req.body.term_label,
        academic_year: req.body.academic_year,
        status: 'draft',
        overall_average: computed.overallAverage,
        attendance_rate: computed.attendanceRate,
        teacher_comment: req.body.teacher_comment || null,
        admin_comment: req.body.admin_comment || null,
        generated_by: req.appUser.id,
        published_at: null
      };

      const card = existing
        ? await reportCardModel.update(existing.id, payload)
        : await reportCardModel.create(payload);

      const entries = await reportCardEntryModel.replaceForReportCard(card.id, computed.entries);
      return success(res, { ...card, entries }, existing ? 'Report card regenerated successfully' : 'Report card generated successfully', existing ? 200 : 201);
    } catch (error) {
      return next(error);
    }
  },

  publish: async (req, res, next) => {
    try {
      const existing = await reportCardModel.getById(req.params.id);
      const data = await reportCardModel.update(req.params.id, {
        status: 'published',
        published_at: new Date().toISOString(),
        admin_comment: req.body.admin_comment === undefined ? existing.admin_comment : req.body.admin_comment
      });

      notificationService.notifyReportCardCreated(data).catch(e => {
        console.error('Notification dispatch failed for report card publish:', e);
      });

      const entries = await reportCardEntryModel.getByReportCardIds([data.id]);
      return success(res, { ...data, entries }, 'Report card published successfully');
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const card = await reportCardModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassAccess(teacher.id, card.class_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        if (student.id !== card.student_id || card.status !== 'published') {
          throw createHttpError(403, 'Students can only access their own published report cards');
        }
      }

      const entries = await reportCardEntryModel.getByReportCardIds([card.id]);
      return success(res, { ...card, entries });
    } catch (error) {
      return next(error);
    }
  },

  transcript: async (req, res, next) => {
    try {
      await accessService.ensureAppUserCanAccessStudent(req.appUser, req.params.studentId);
      const cards = await reportCardModel.getByStudentId(req.params.studentId, 'published');
      return success(res, await hydrateReportCards(cards));
    } catch (error) {
      return next(error);
    }
  }
};
