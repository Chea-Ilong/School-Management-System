import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { studentModel } from './student.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';

export const studentController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await studentModel.getAll(req.query));
      }

      const teacher = await accessService.getTeacherProfile(req.appUser);
      const classIds = await accessService.getTeacherClassIds(teacher.id);
      const rows = await studentModel.getByClassIds(classIds);
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await studentModel.create(req.body);
      return success(res, data, 'Student created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await studentModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasStudentAccess(teacher.id, data.id);
      }

      if (req.appUser.role === 'student') {
        await accessService.ensureStudentOwnsRecord(req.appUser, data.id);
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await studentModel.update(req.params.id, req.body);
      return success(res, data, 'Student updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await studentModel.remove(req.params.id);
      return success(res, data, 'Student deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
