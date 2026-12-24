import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { quizBankQuestionModel } from './quizBankQuestion.model.js';
import { normalizeQuizQuestion, sanitizeQuizBankQuestion } from './quiz.service.js';

export const quizBankQuestionController = {
  list: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      const rows = await quizBankQuestionModel.getByTeacherId(teacher.id);
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      if (req.body.class_subject_id) {
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, req.body.class_subject_id);
      }

      const normalized = normalizeQuizQuestion(req.body, 0);
      const data = await quizBankQuestionModel.create({
        teacher_id: teacher.id,
        class_subject_id: req.body.class_subject_id || null,
        prompt: normalized.prompt,
        question_type: normalized.question_type,
        options: normalized.options,
        correct_option: normalized.correct_option,
        expected_answer: normalized.expected_answer,
        default_points: normalized.points
      });

      return success(res, sanitizeQuizBankQuestion(data), 'Question bank entry created successfully', 201);
    } catch (error) {
      return next(error);
    }
  }
};
