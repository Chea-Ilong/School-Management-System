import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { assignmentModel } from '../assignments/assignment.model.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { submissionModel } from './submission.model.js';
import { storageService } from '../../shared/storage/storage.service.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { mapPaginatedRows } from '../../shared/utils/pagination.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const attachFiles = async (rows) => {
  const filesByEntity = await storageService.listFilesByEntity('submission', rows.map((row) => row.id));
  return rows.map((row) => ({ ...row, files: filesByEntity.get(row.id) || [] }));
};

export const submissionController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await mapPaginatedRows(await submissionModel.getAll(req.query), attachFiles));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
        const assignments = await assignmentModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
        const rows = await submissionModel.getByAssignmentIds(assignments.map((row) => row.id));
        return success(res, await attachFiles(filterRows(rows, req.query)));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const rows = await submissionModel.getByStudentId(student.id);
      return success(res, await attachFiles(filterRows(rows, req.query)));
    } catch (error) {
      return next(error);
    }
  },

  save: async (req, res, next) => {
    try {
      const student = await accessService.getStudentProfile(req.appUser);
      const assignment = await assignmentModel.getById(req.body.assignment_id);
      const classSubject = await classSubjectModel.getById(assignment.class_subject_id);

      await accessService.ensureStudentBelongsToClass(student.id, classSubject.class_id);

      if (!req.body.submission_text && !req.body.submission_url && !req.files?.length) {
        throw createHttpError(400, 'submission_text, submission_url, or at least one uploaded file is required');
      }

      const payload = {
        assignment_id: req.body.assignment_id,
        student_id: student.id,
        submission_text: req.body.submission_text || null,
        submission_url: req.body.submission_url || null,
        status: 'submitted',
        submitted_at: new Date().toISOString()
      };

      const existing = await submissionModel.getByAssignmentAndStudent(assignment.id, student.id);
      const data = existing
        ? await submissionModel.update(existing.id, payload)
        : await submissionModel.create(payload);
      await storageService.uploadFiles('submission', data.id, req.files, req.appUser.id);
      const withFiles = await attachFiles([data]);

      const message = existing ? 'Assignment submission updated successfully' : 'Assignment submission created successfully';
      return success(res, withFiles[0], message, existing ? 200 : 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await submissionModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasAssignmentAccess(teacher.id, data.assignment_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        if (student.id !== data.student_id) {
          throw createHttpError(403, 'Students can only access their own submissions');
        }
      }

      const withFiles = await attachFiles([data]);
      return success(res, withFiles[0]);
    } catch (error) {
      return next(error);
    }
  }
};
