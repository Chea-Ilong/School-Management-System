import { createCrudController } from './_crud.controller.js';
import { notificationModel } from '../models/notification.model.js';
import { getPagination } from '../utils/pagination.js';
import { success } from '../utils/apiResponse.js';
import { supabaseAdmin } from '../config/supabaseClient.js';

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
