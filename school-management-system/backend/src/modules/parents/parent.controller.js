import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { parentModel } from './parent.model.js';
import { studentParentModel } from './studentParent.model.js';
import { attendanceModel } from '../attendance/attendance.model.js';
import { gradeModel } from '../grades/grade.model.js';
import { reportCardModel } from '../report-cards/reportCard.model.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { assignmentModel } from '../assignments/assignment.model.js';
import { materialModel } from '../materials/material.model.js';
import { timetableEntryModel } from '../timetable/timetableEntry.model.js';
import { quizModel } from '../quizzes/quiz.model.js';
import { announcementModel } from '../announcements/announcement.model.js';
import { calendarEventModel } from '../calendar-events/calendarEvent.model.js';
import { storageService } from '../../shared/storage/storage.service.js';
import { filterRows } from '../../shared/utils/filterRows.js';

export const parentController = {
  getAllParents: async (req, res, next) => {
    try {
      const data = await parentModel.getAll();
      return success(res, filterRows(data, req.query));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await parentModel.create(req.body);
      return success(res, data, 'Parent profile created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  linkStudent: async (req, res, next) => {
    try {
      const { parentId, studentId } = req.params;
      const { relationship_type } = req.body;
      const data = await studentParentModel.create({
        parent_id: parentId,
        student_id: studentId,
        relationship_type: relationship_type || 'parent'
      });
      return success(res, data, 'Student linked to parent successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  unlinkStudent: async (req, res, next) => {
    try {
      const { parentId, studentId } = req.params;
      // studentParentModel needs a custom remove method if there's no single 'id' column,
      // but let's use supabase directly here or add it to model
      await studentParentModel.removeByCompositeKey(parentId, studentId);
      return success(res, null, 'Student unlinked successfully');
    } catch (error) {
      return next(error);
    }
  },

  // Admin-facing counterpart to getMyStudents: reads the links for a named parent
  // rather than for the caller. The admin parents screen calls this per row.
  getLinkedStudents: async (req, res, next) => {
    try {
      const students = await studentParentModel.getStudentsByParentId(req.params.parentId);
      return success(res, students);
    } catch (error) {
      return next(error);
    }
  },

  getMyStudents: async (req, res, next) => {
    try {
      const parent = await accessService.getParentProfile(req.appUser);
      const students = await studentParentModel.getStudentsByParentId(parent.id);
      return success(res, students);
    } catch (error) {
      return next(error);
    }
  },

  getStudentAttendance: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const rows = await attendanceModel.getByStudentId(studentId);
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentGrades: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const rows = await gradeModel.getByStudentId(studentId);
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentReportCards: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const rows = await reportCardModel.getByStudentId(studentId);
      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentAssignments: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const classIds = await accessService.getStudentClassIds(studentId);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await assignmentModel.getByClassSubjectIds(classSubjects.map((item) => item.id));

      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentMaterials: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const classIds = await accessService.getStudentClassIds(studentId);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await materialModel.getByClassSubjectIds(classSubjects.map((row) => row.id));

      const filesByEntity = await storageService.listFilesByEntity('material', rows.map((row) => row.id));
      const withFiles = rows.map((row) => ({ ...row, files: filesByEntity.get(row.id) || [] }));

      return success(res, filterRows(withFiles, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentTimetable: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const classIds = await accessService.getStudentClassIds(studentId);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await timetableEntryModel.getByClassSubjectIds(classSubjects.map((item) => item.id));

      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentQuizzes: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const classIds = await accessService.getStudentClassIds(studentId);
      const classSubjects = await classSubjectModel.getByClassIds(classIds);
      const rows = await quizModel.getByClassSubjectIds(classSubjects.map((item) => item.id));

      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentAnnouncements: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const classIds = await accessService.getStudentClassIds(studentId);
      const rows = await announcementModel.getVisible('student', classIds);

      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  },

  getStudentCalendarEvents: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const parent = await accessService.getParentProfile(req.appUser);
      await accessService.ensureParentHasStudentAccess(parent.id, studentId);

      const classIds = await accessService.getStudentClassIds(studentId);
      const rows = await calendarEventModel.getVisible('student', classIds);

      return success(res, filterRows(rows, req.query));
    } catch (error) {
      return next(error);
    }
  }
};
