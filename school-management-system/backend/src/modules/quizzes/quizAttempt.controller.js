import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { quizAttemptModel } from './quizAttempt.model.js';
import { quizModel } from './quiz.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { createHttpError } from '../../shared/utils/httpError.js';
import { applyManualReview, scoreQuizAttempt } from './quiz.service.js';

const ensureQuizIsOpenForStudent = (quiz) => {
  const now = Date.now();

  if (quiz.available_from && now < new Date(quiz.available_from).getTime()) {
    throw createHttpError(403, 'This quiz is not available yet');
  }

  if (quiz.due_date && now > new Date(quiz.due_date).getTime()) {
    throw createHttpError(403, 'This quiz is already closed');
  }
};

export const quizAttemptController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await quizAttemptModel.getAll(req.query));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
        const quizzes = await quizModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
        const rows = await quizAttemptModel.getByQuizIds(quizzes.map((row) => row.id));
        return success(res, filterRows(rows, req.query));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      return success(res, filterRows(await quizAttemptModel.getByStudentId(student.id), req.query));
    } catch (error) {
      return next(error);
    }
  },

  submit: async (req, res, next) => {
    try {
      const student = await accessService.getStudentProfile(req.appUser);
      const quiz = await quizModel.getById(req.params.id);
      const classSubject = await classSubjectModel.getById(quiz.class_subject_id);

      await accessService.ensureStudentBelongsToClass(student.id, classSubject.class_id);
      ensureQuizIsOpenForStudent(quiz);

      const previousAttempts = await quizAttemptModel.getAllByQuizAndStudent(quiz.id, student.id);
      if (previousAttempts.length >= Number(quiz.attempt_limit || 1)) {
        throw createHttpError(403, 'This quiz has reached its attempt limit');
      }

      const scoring = scoreQuizAttempt(quiz.questions, req.body.answers || []);
      const data = await quizAttemptModel.create({
        quiz_id: quiz.id,
        student_id: student.id,
        attempt_number: previousAttempts.length + 1,
        answers: scoring.answers,
        status: scoring.status,
        auto_score: scoring.autoScore,
        manual_score: scoring.manualScore,
        score: scoring.totalScore,
        max_score: scoring.maxScore,
        started_at: new Date().toISOString(),
        submitted_at: new Date().toISOString()
      });

      return success(res, data, 'Quiz submitted successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  review: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      const attempt = await quizAttemptModel.getById(req.params.id);
      const quiz = await quizModel.getById(attempt.quiz_id);
      await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, quiz.class_subject_id);

      const scoring = applyManualReview(quiz.questions, attempt.answers || [], req.body.reviews || []);
      const data = await quizAttemptModel.update(req.params.id, {
        answers: scoring.answers,
        status: scoring.status,
        auto_score: scoring.autoScore,
        manual_score: scoring.manualScore,
        score: scoring.totalScore,
        max_score: scoring.maxScore,
        feedback: req.body.feedback || null,
        graded_by: teacher.id,
        graded_at: new Date().toISOString()
      });

      return success(res, data, 'Quiz attempt reviewed successfully');
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await quizAttemptModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const quiz = await quizModel.getById(data.quiz_id);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, quiz.class_subject_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        if (student.id !== data.student_id) {
          throw createHttpError(403, 'Students can only access their own quiz attempts');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }
};
