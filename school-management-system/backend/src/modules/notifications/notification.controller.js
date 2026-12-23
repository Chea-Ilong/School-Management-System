import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { notificationModel } from './notification.model.js';
import { getPagination, toCursorPage } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';

const baseController = createCrudController(notificationModel, {
	resourceName: 'Notification',
	withListFilters: true
});

export const notificationController = {
	...baseController,
	list: async (req, res, next) => {
		try {
			const pagination = getPagination(req, {
				defaultSortBy: 'created_at',
				allowedSortBy: ['created_at', 'read_at']
			});
			const { user_id: userId, is_read: isRead } = req.query;

			const page = await notificationModel.getPage(
				{
					recipientId: req.appUser.role === 'admin' ? null : req.appUser.id,
					userId,
					isRead: isRead === 'true' || isRead === 'false' ? isRead === 'true' : null
				},
				pagination
			);

			return success(res, toCursorPage(page, pagination));
		} catch (error) {
			return next(error);
		}
	},
	// The three handlers below override generic CRUD handlers that had no user_id
	// predicate, so any authenticated user could read, rewrite or delete another
	// user's notification by id.
	getById: async (req, res, next) => {
		try {
			const notification = await accessService.ensureOwnsNotification(req.appUser, req.params.id);
			return success(res, notification);
		} catch (error) {
			return next(error);
		}
	},
	update: async (req, res, next) => {
		try {
			await accessService.ensureOwnsNotification(req.appUser, req.params.id);

			// Recipients may only flip read state; nothing else about a notification
			// (user_id, title, message, link) is client-writable.
			const payload =
				req.appUser.role === 'admin'
					? req.body
					: { is_read: Boolean(req.body.is_read) };

			const data = await notificationModel.update(req.params.id, payload);
			return success(res, data, 'Notification updated successfully');
		} catch (error) {
			return next(error);
		}
	},
	remove: async (req, res, next) => {
		try {
			await accessService.ensureOwnsNotification(req.appUser, req.params.id);
			const data = await notificationModel.remove(req.params.id);
			return success(res, data, 'Notification deleted successfully');
		} catch (error) {
			return next(error);
		}
	},
	readAll: async (req, res, next) => {
		try {
			await notificationModel.markAllRead(req.appUser.id);
			return success(res, null, 'All notifications marked as read', 200);
		} catch (error) {
			return next(error);
		}
	}
};
