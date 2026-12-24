import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { leaveRequestModel } from './leaveRequest.model.js';
import { leaveRequestService } from './leaveRequest.service.js';
import { success } from '../../shared/utils/apiResponse.js';
import { notificationService } from '../notifications/notification.service.js';
import { accessService } from '../../shared/access/access.service.js';

const baseController = createCrudController(leaveRequestModel, {
	resourceName: 'LeaveRequest',
	withListFilters: true
});

export const leaveRequestController = {
	...baseController,
	list: async (req, res, next) => {
		try {
			const filters = { ...req.query };
			if (req.appUser.role === 'parent' || req.appUser.role === 'student') {
				filters.user_id = req.appUser.id;
			}

			// Teachers previously fell through with no scoping and received every leave
			// request in the school, including other staff and unrelated families.
			if (req.appUser.role === 'teacher') {
				return success(res, await leaveRequestService.listForTeacher(req.appUser, filters));
			}

			const data = await leaveRequestModel.getAll(filters);
			return success(res, data);
		} catch (error) {
			return next(error);
		}
	},
	getById: async (req, res, next) => {
		try {
			const data = await accessService.ensureCanAccessLeaveRequest(req.appUser, req.params.id);
			return success(res, data);
		} catch (error) {
			return next(error);
		}
	},
	remove: async (req, res, next) => {
		try {
			await accessService.ensureCanAccessLeaveRequest(req.appUser, req.params.id);
			const data = await leaveRequestModel.remove(req.params.id);
			return success(res, data, 'LeaveRequest deleted successfully');
		} catch (error) {
			return next(error);
		}
	},
	create: async (req, res, next) => {
		try {
			// user_id and status came from the request body, so a student could file a
			// request in another family's name, or self-approve one.
			const isAdmin = req.appUser.role === 'admin';
			const studentId = req.body.student_id || null;

			await accessService.ensureCanFileLeaveForStudent(req.appUser, studentId);

			const payload = {
				...req.body,
				user_id: isAdmin && req.body.user_id ? req.body.user_id : req.appUser.id,
				student_id: studentId,
				status: isAdmin && req.body.status ? req.body.status : 'pending'
			};

			delete payload.reviewed_by;
			delete payload.reviewed_at;

			const data = await leaveRequestModel.create(payload);

      notificationService.notifyLeaveRequested(data).catch((e) => {
        console.error('Notification dispatch failed for leave request:', e);
      });

			return success(res, data, 'LeaveRequest created successfully', 201);
		} catch (error) {
			return next(error);
		}
	},
	update: async (req, res, next) => {
		try {
			const existing = await leaveRequestModel.getById(req.params.id);

			// Whitelisted: the route spread req.body, so a reviewer note sent as `reason`
			// overwrote the requester's own justification with no audit copy.
			const payload = {
				reviewed_by: req.appUser.id,
				reviewed_at: new Date().toISOString()
			};

			if (req.body.status !== undefined) {
				payload.status = req.body.status;
			}
			if (req.body.review_comment !== undefined) {
				payload.review_comment = String(req.body.review_comment).trim() || null;
			}

			const data = await leaveRequestModel.update(req.params.id, payload);

			// Dates and student now always come from the stored row: they are no longer
			// client-writable on update.
			if (payload.status === 'approved' && existing.student_id) {
				await leaveRequestService.excuseAttendance(existing.student_id, existing.start_date, existing.end_date);
			}

			return success(res, data, 'LeaveRequest updated successfully');
		} catch (error) {
			return next(error);
		}
	}
};
