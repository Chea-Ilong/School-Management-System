import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { classSubjectModel } from '../class-subjects/classSubject.model.js';
import { discussionMessageModel } from './discussionMessage.model.js';
import { discussionThreadModel } from './discussionThread.model.js';
import { filterRows } from '../../shared/utils/filterRows.js';
import { mapPaginatedRows } from '../../shared/utils/pagination.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const getScopedClassSubjectIds = async (appUser) => {
  if (appUser.role === 'admin') {
    return null;
  }

  if (appUser.role === 'teacher') {
    const teacher = await accessService.getTeacherProfile(appUser);
    const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
    return classSubjects.map((row) => row.id);
  }

  const student = await accessService.getStudentProfile(appUser);
  const classIds = await accessService.getStudentClassIds(student.id);
  const rows = await classSubjectModel.getByClassIds(classIds);
  return rows.map((row) => row.id);
};

const ensureThreadAccess = async (appUser, thread) => {
  await accessService.ensureAppUserCanAccessClassSubject(appUser, thread.class_subject_id);
};

export const discussionController = {
  list: async (req, res, next) => {
    try {
      const scopedIds = await getScopedClassSubjectIds(req.appUser);
      const rows = req.appUser.role === 'admin'
        ? await discussionThreadModel.getAll(req.query)
        : await discussionThreadModel.getByClassSubjectIds(scopedIds);
      return success(res, await mapPaginatedRows(rows, (items) => filterRows(items, req.query)));
    } catch (error) {
      return next(error);
    }
  },

  createThread: async (req, res, next) => {
    try {
      await accessService.ensureAppUserCanAccessClassSubject(req.appUser, req.body.class_subject_id);
      const data = await discussionThreadModel.create({
        class_subject_id: req.body.class_subject_id,
        title: req.body.title,
        body: req.body.body || null,
        created_by_user_id: req.appUser.id,
        created_by_role: req.appUser.role,
        locked: false
      });

      return success(res, data, 'Discussion thread created successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const thread = await discussionThreadModel.getById(req.params.id);
      await ensureThreadAccess(req.appUser, thread);
      const messages = await discussionMessageModel.getByThreadId(thread.id);
      return success(res, { ...thread, messages });
    } catch (error) {
      return next(error);
    }
  },

  createMessage: async (req, res, next) => {
    try {
      const thread = await discussionThreadModel.getById(req.params.id);
      await ensureThreadAccess(req.appUser, thread);

      if (thread.locked && req.appUser.role === 'student') {
        throw createHttpError(403, 'This thread is locked');
      }

      const data = await discussionMessageModel.create({
        thread_id: thread.id,
        message: req.body.message,
        created_by_user_id: req.appUser.id,
        created_by_role: req.appUser.role
      });

      return success(res, data, 'Reply posted successfully', 201);
    } catch (error) {
      return next(error);
    }
  },

  updateLock: async (req, res, next) => {
    try {
      const thread = await discussionThreadModel.getById(req.params.id);
      if (req.appUser.role === 'teacher') {
        const teacher = await accessService.getTeacherProfile(req.appUser);
        await accessService.ensureTeacherHasClassSubjectAccess(teacher.id, thread.class_subject_id);
      }

      const data = await discussionThreadModel.update(req.params.id, {
        locked: Boolean(req.body.locked)
      });

      return success(res, data, data.locked ? 'Thread locked successfully' : 'Thread unlocked successfully');
    } catch (error) {
      return next(error);
    }
  }
};
