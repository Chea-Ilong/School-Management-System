import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { timetableEntryModel } from './timetableEntry.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { createHttpError } from '../../shared/utils/httpError.js';

export const timetableEntryController = {
  list: async (req, res, next) => {
    try {
      if (req.appUser.role === 'admin') {
        return success(res, filterRows(await timetableEntryModel.getAll(), req.query));
      }

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
        const rows = await timetableEntryModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
        return success(res, filterRows(rows, req.query));
      }

      const student = await accessService.getStudentProfile(req.appUser);
      const classIds = await accessService.getStudentClassIds(student.id);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await timetableEntryModel.getByClassSubjectIds(classSubjects.map((row) => row.id));
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await timetableEntryModel.create(req.body);
      return success(res, data, 'Timetable entry created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await timetableEntryModel.getById(req.params.id);

      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, data.class_subject_id);
      }

      if (req.appUser.role === 'student') {
        const student = await accessService.getStudentProfile(req.appUser);
        const classIds = await accessService.getStudentClassIds(student.id);
        const classSubject = await classSubjectModel.getById(data.class_subject_id);
        if (!classIds.includes(classSubject.class_id)) {
          throw createHttpError(403, 'Students can only access timetable entries for their enrolled classes');
        }
      }

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await timetableEntryModel.update(req.params.id, req.body);
      return success(res, data, 'Timetable entry updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await timetableEntryModel.remove(req.params.id);
      return success(res, data, 'Timetable entry deleted successfully');
    } catch (error) {
      return next(error);
    }
  }
};
