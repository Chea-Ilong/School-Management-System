import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { assignmentModel } from './assignment.model.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { createHttpError } from '../../shared/utils/httpError.js';
import { notificationService } from '../notifications/notification.service.js';

export const assignmentController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await assignmentModel.getAll(req.query));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
        const rows = await assignmentModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
        return success(res, filterRows(rows, req.query));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const classIds = await accessService.getStudentClassIds(student.id);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await assignmentModel.getByClassSubjectIds(classSubjects.map((item) => item.id));

      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, req.body.class_subject_id);

      const data = await assignmentModel.create({
        ...req.body,
        created_by: teacher.id
      });

      notificationService.notifyAssignmentCreated(data).catch((e) => {
        console.error('Notification dispatch failed for assignment create:', e);
      });

      return success(res, data, 'Assignment created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await assignmentModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, data.class_subject_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        const classIds = await accessService.getStudentClassIds(student.id);
        const classSubject = await classSubjectModel.getById(data.class_subject_id);
        if (!classIds.includes(classSubject.class_id)) {
          throw createHttpError(403, 'Students can only access assignments for their enrolled classes');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const existing = await accessService.ensureTeacherHasAssignmentAccess(teacher.id, req.params.id);
        if (req.body.class_subject_id && req.body.class_subject_id !== existing.class_subject_id) {
          await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, req.body.class_subject_id);
        }
        req.body.created_by = teacher.id;
      }

      const data = await assignmentModel.update(req.params.id, req.body);
      return success(res, data, 'Assignment updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasAssignmentAccess(teacher.id, req.params.id);
      }

      const data = await assignmentModel.remove(req.params.id);
      return success(res, data, 'Assignment deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
