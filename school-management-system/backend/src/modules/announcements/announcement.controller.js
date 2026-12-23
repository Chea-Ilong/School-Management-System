import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { announcementModel } from './announcement.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const isAnnouncementVisible = (announcement, role, classIds) => {
  const roleVisible = !announcement.target_role || announcement.target_role === role;
  const classVisible = !announcement.class_id || classIds.includes(announcement.class_id);
  return roleVisible && classVisible;
};

export const announcementController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await announcementModel.getAll(req.query));
      }

      const classIds =
        req.appUser.role === 'teacher'
          ? await accessService.getTeacherClassIds((await accessService.getTeacherProfile(req.appUser)).id)
          : await accessService.getStudentClassIds((await accessService.getStudentProfile(req.appUser)).id);

      return success(res, await announcementModel.getVisible(req.appUser.role, classIds));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await announcementModel.create({
        ...req.body,
        posted_by: req.appUser.id
      });
      try {
        await notificationService.notifyAnnouncementCreated(data);
      } catch (notificationError) {
        console.error('Notification dispatch failed for announcement create:', notificationError);
      }
      return success(res, data, 'Announcement created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await announcementModel.getById(req.params.id);

      if (req.appUser.role !== 'admin') {
        const classIds =
          req.appUser.role === 'teacher'
            ? await accessService.getTeacherClassIds((await accessService.getTeacherProfile(req.appUser)).id)
            : await accessService.getStudentClassIds((await accessService.getStudentProfile(req.appUser)).id);

        if (!isAnnouncementVisible(data, req.appUser.role, classIds)) {
          throw createHttpError(403, 'You do not have access to this announcement');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await announcementModel.update(req.params.id, {
        ...req.body,
        posted_by: req.appUser.id
      });
      return success(res, data, 'Announcement updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await announcementModel.remove(req.params.id);
      return success(res, data, 'Announcement deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
