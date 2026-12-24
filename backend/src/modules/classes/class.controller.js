import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { classModel } from './class.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { createHttpError } from '../../shared/utils/httpError.js';

export const classController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await classModel.getAll(req.query));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classIds = await accessService.getTeacherClassIds(teacher.id);
        const rows = await classModel.getByIds(classIds);
        return success(res, filterRows(rows, req.query));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const classIds = await accessService.getStudentClassIds(student.id);
      const rows = await classModel.getByIds(classIds);
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await classModel.create(req.body);
      return success(res, data, 'Class created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await classModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassAccess(teacher.id, data.id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        const classIds = await accessService.getStudentClassIds(student.id);
        if (!classIds.includes(data.id)) {
          throw createHttpError(403, 'Students can only access their enrolled classes');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await classModel.update(req.params.id, req.body);
      return success(res, data, 'Class updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await classModel.remove(req.params.id);
      return success(res, data, 'Class deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
