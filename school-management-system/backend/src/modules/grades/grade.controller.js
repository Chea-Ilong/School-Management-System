import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { assignmentModel } from '../assignments/assignment.model.js';
import { gradeModel } from './grade.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { notificationService } from '../notifications/notification.service.js';

export const gradeController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await gradeModel.getAll(req.query));
      }

      const teacher = await accessService.getTeacherProfile(req.appUser);
      const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
      const assignments = await assignmentModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
      const rows = await gradeModel.getByAssignmentIds(assignments.map((row) => row.id));
      const data = filterRows(rows, { ...req.query, graded_by: teacher.id });
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      const assignment = await accessService.ensureTeacherHasAssignmentAccess(teacher.id, req.body.assignment_id);
      const classSubject = await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, assignment.class_subject_id);
      await accessService.ensureStudentBelongsToClass(req.body.student_id, classSubject.class_id);

      const data = await gradeModel.create({
        ...req.body,
        graded_by: teacher.id
      });

      try {
        await notificationService.notifyGradePosted(data);
      } catch (notificationError) {
        console.error('Notification dispatch failed for grade create:', notificationError);
      }

      return success(res, data, 'Grade created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const existing = await gradeModel.getById(req.params.id);
        const assignment = await accessService.ensureTeacherHasAssignmentAccess(
          teacher.id,
          req.body.assignment_id || existing.assignment_id
        );
        const classSubject = await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, assignment.class_subject_id);
        await accessService.ensureStudentBelongsToClass(req.body.student_id || existing.student_id, classSubject.class_id);
        req.body.graded_by = teacher.id;
      }

      const data = await gradeModel.update(req.params.id, req.body);
      return success(res, data, 'Grade updated successfully');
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

      const data = await gradeModel.getByStudentId(req.params.id);
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }
};
