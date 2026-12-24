import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { attendanceModel } from './attendance.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { notificationService } from '../notifications/notification.service.js';

export const attendanceController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await attendanceModel.getAll(req.query));
      }

      const teacher = await accessService.getTeacherProfile(req.appUser);
      const classIds = await accessService.getTeacherClassIds(teacher.id);
      const rows = await attendanceModel.getByClassIds(classIds);
      const ownRows = rows.filter((row) => row.marked_by === teacher.id);
      const scopedFilters = { ...req.query, marked_by: teacher.id };
      const data = filterRows(ownRows, scopedFilters);
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      await accessService.ensureTeacherHasClassAccess(teacher.id, req.body.class_id);
      await accessService.ensureStudentBelongsToClass(req.body.student_id, req.body.class_id);

      const data = await attendanceModel.create({
        ...req.body,
        marked_by: teacher.id
      });

      try {
        await notificationService.notifyAttendanceAbsent(data);
      } catch (notificationError) {
        console.error('Notification dispatch failed for attendance create:', notificationError);
      }

      return success(res, data, 'Attendance created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const existing = await attendanceModel.getById(req.params.id);
        await accessService.ensureTeacherHasClassAccess(teacher.id, existing.class_id);
        await accessService.ensureStudentBelongsToClass(req.body.student_id || existing.student_id, req.body.class_id || existing.class_id);
        req.body.marked_by = teacher.id;
      }

      const data = await attendanceModel.update(req.params.id, req.body);
      try {
        await notificationService.notifyAttendanceAbsent(data);
      } catch (notificationError) {
        console.error('Notification dispatch failed for attendance update:', notificationError);
      }
      return success(res, data, 'Attendance updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  getByStudentId: async (req, res, next) => {
    try {
      if (req.appUser?.role === 'student') {
        await accessService.ensureStudentOwnsRecord(req.appUser, req.params.id);
      }

      if (req.appUser?.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasStudentAccess(teacher.id, req.params.id);
      }

      const data = await attendanceModel.getByStudentId(req.params.id);
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }
};
