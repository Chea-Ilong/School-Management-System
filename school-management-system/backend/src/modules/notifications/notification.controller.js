import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { notificationModel } from './notification.model.js';
import { getPagination } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { accessService } from '../../shared/access/access.service.js';

const baseController = createCrudController(notificationModel, {
	resourceName: 'Notification',
	withListFilters: true
});

export const notificationController = {
	...baseController,
	list: async (req, res, next) => {
		try {
			const { limit, offset, cursor, sortBy, sortOrder } = getPagination(req, {
				defaultSortBy: 'created_at',
				allowedSortBy: ['created_at', 'read_at']
			});
			let query = supabaseAdmin.from('notifications').select('*', { count: 'exact' });

			if (req.appUser?.role !== 'admin') {
				query = query.eq('user_id', req.appUser.id);
			}

			if (req.query.user_id) {
				query = query.eq('user_id', req.query.user_id);
			}

			if (req.query.is_read === 'true' || req.query.is_read === 'false') {
				query = query.eq('is_read', req.query.is_read === 'true');
			}

			if (cursor) {
				query = query.lt('created_at', cursor);
			}

			query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(offset, offset + limit - 1);

			const { data, count, error } = await query;
			if (error) {
				throw error;
			}

			return success(res, {
				data,
				count,
				page: Math.floor(offset / limit) + 1,
				limit,
				nextCursor: data.length > 0 ? data[data.length - 1].created_at : null
			});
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
			const { error } = await supabaseAdmin
				.from('notifications')
				.update({ is_read: true, read_at: new Date().toISOString() })
				.eq('user_id', req.appUser.id)
				.eq('is_read', false);

			if (error) {
				throw error;
			}
			return success(res, null, 'All notifications marked as read', 200);
		} catch (error) {
			return next(error);
		}
	}
};
