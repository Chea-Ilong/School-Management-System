import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { classSubjectModel } from './classSubject.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { createHttpError } from '../../shared/utils/httpError.js';

export const classSubjectController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await classSubjectModel.getAll(req.query));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        return success(res, filterRows(await classSubjectModel.getByTeacherId(teacher.id), req.query));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const classIds = await accessService.getStudentClassIds(student.id);
      return success(res, filterRows(await classSubjectModel.getByClassIds(classIds), req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await classSubjectModel.create(req.body);
      return success(res, data, 'Class subject created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await classSubjectModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, data.id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        const classIds = await accessService.getStudentClassIds(student.id);
        if (!classIds.includes(data.class_id)) {
          throw createHttpError(403, 'Students can only access class subjects for their enrolled classes');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await classSubjectModel.update(req.params.id, req.body);
      return success(res, data, 'Class subject updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await classSubjectModel.remove(req.params.id);
      return success(res, data, 'Class subject deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
