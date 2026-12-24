import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { calendarEventModel } from './calendarEvent.model.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const isEventVisible = (event, role, classIds) => {
  const roleVisible = !event.target_role || event.target_role === role;
  const classVisible = !event.class_id || classIds.includes(event.class_id);
  return roleVisible && classVisible;
};

export const calendarEventController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await calendarEventModel.getAll(req.query));
      }

      const classIds =
        req.appUser.role === 'teacher'
          ? await accessService.getTeacherClassIds((await accessService.getTeacherProfile(req.appUser)).id)
          : await accessService.getStudentClassIds((await accessService.getStudentProfile(req.appUser)).id);

      return success(res, await calendarEventModel.getVisible(req.appUser.role, classIds));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await calendarEventModel.create({
        ...req.body,
        created_by: req.appUser.id
      });
      return success(res, data, 'Calendar event created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await calendarEventModel.getById(req.params.id);

      if (req.appUser.role !== 'admin') {
        const classIds =
          req.appUser.role === 'teacher'
            ? await accessService.getTeacherClassIds((await accessService.getTeacherProfile(req.appUser)).id)
            : await accessService.getStudentClassIds((await accessService.getStudentProfile(req.appUser)).id);

        if (!isEventVisible(data, req.appUser.role, classIds)) {
          throw createHttpError(403, 'You do not have access to this calendar event');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await calendarEventModel.update(req.params.id, {
        ...req.body,
        created_by: req.appUser.id
      });
      return success(res, data, 'Calendar event updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await calendarEventModel.remove(req.params.id);
      return success(res, data, 'Calendar event deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
