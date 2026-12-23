import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { materialModel } from './material.model.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { storageService } from '../../shared/storage/storage.service.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { mapPaginatedRows } from '../../shared/utils/pagination.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const attachFiles = async (rows) => {
  const filesByEntity = await storageService.listFilesByEntity('material', rows.map((row) => row.id));
  return rows.map((row) => ({ ...row, files: filesByEntity.get(row.id) || [] }));
};

export const materialController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, await mapPaginatedRows(await materialModel.getAll(req.query), attachFiles));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
        const rows = await materialModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
        return success(res, await attachFiles(filterRows(rows, req.query)));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const classIds = await accessService.getStudentClassIds(student.id);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await materialModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
      return success(res, await attachFiles(filterRows(rows, req.query)));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const teacher = await accessService.getTeacherProfile(req.appUser);
      await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, req.body.class_subject_id);

      const data = await materialModel.create({
        ...req.body,
        created_by: teacher.id
      });
      const files = await storageService.uploadFiles('material', data.id, req.files, req.appUser.id);

      return success(res, { ...data, files }, 'Course material created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const material = await materialModel.getById(req.params.id);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, material.class_subject_id);
      }

      await storageService.deleteFilesByEntity('material', req.params.id);
      const data = await materialModel.remove(req.params.id);
      return success(res, data, 'Course material deleted successfully');
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await materialModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, data.class_subject_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        const classIds = await accessService.getStudentClassIds(student.id);
        const classSubject = await classSubjectModel.getById(data.class_subject_id);
        if (!classIds.includes(classSubject.class_id)) {
          throw createHttpError(403, 'Students can only access materials for their enrolled classes');
        }
      }

      const withFiles = await attachFiles([data]);
      return success(res, withFiles[0]);
    } catch (error) {
      return next(error);
    }
  }
};
