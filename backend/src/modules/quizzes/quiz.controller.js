import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { quizBankQuestionModel } from './quizBankQuestion.model.js';
import { quizModel } from './quiz.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { createHttpError } from '../../shared/utils/httpError.js';
import { normalizeQuizQuestion, sanitizeQuizForStudent } from './quiz.service.js';

const buildBankQuestionMap = async (teacherId, questions) => {
  const bankIds = [...new Set((questions || []).map((question) => question.bank_question_id).filter(Boolean))];
  if (!bankIds.length) {
    return new Map();
  }

  const rows = await quizBankQuestionModel.getByIds(bankIds);
  if (rows.length !== bankIds.length) {
    throw createHttpError(400, 'One or more question bank entries were not found');
  }

  for (const row of rows) {
    if (row.teacher_id !== teacherId) {
      throw createHttpError(403, 'Teachers can only use their own question bank entries');
    }
  }

  return new Map(rows.map((row) => [row.id, row]));
};

export const quizController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await quizModel.getAll(req.query));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
        return success(res, filterRows(await quizModel.getByClassSubjectIds(classSubjects.map((row) => row.id)), req.query));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const classIds = await accessService.getStudentClassIds(student.id);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await quizModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
      return success(res, filterRows(rows, req.query).map((quiz) => sanitizeQuizForStudent(quiz)));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, req.body.class_subject_id);
      const bankQuestionMap = await buildBankQuestionMap(teacher.id, req.body.questions || []);

      const data = await quizModel.create({
        ...req.body,
        attempt_limit: Number(req.body.attempt_limit || 1),
        questions: (req.body.questions || []).map((question, index) =>
          normalizeQuizQuestion(question, index, bankQuestionMap.get(question.bank_question_id))
        ),
        created_by: teacher.id
      });

      return success(res, data, 'Quiz created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await quizModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, data.class_subject_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        const classIds = await accessService.getStudentClassIds(student.id);
        const classSubject = await classSubjectModel.getById(data.class_subject_id);
        if (!classIds.includes(classSubject.class_id)) {
          throw createHttpError(403, 'Students can only access quizzes for their enrolled classes');
        }

        return success(res, sanitizeQuizForStudent(data));
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }
};
