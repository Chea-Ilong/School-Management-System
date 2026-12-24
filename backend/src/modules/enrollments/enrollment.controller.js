import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { enrollmentModel } from './enrollment.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';

export const enrollmentController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await enrollmentModel.getAll(req.query));
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        return success(res, await enrollmentModel.getByStudentId(student.id));
      }

      const teacher = await accessService.getTeacherProfile(req.appUser);
      const classIds = await accessService.getTeacherClassIds(teacher.id);
      const data = filterRows(await enrollmentModel.getByClassIds(classIds), req.query);
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await enrollmentModel.create(req.body);
      return success(res, data, 'Enrollment created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await enrollmentModel.remove(req.params.id);
      return success(res, data, 'Enrollment deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
