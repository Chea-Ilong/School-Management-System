import { createCrudController } from './_crud.controller.js';
import { leaveRequestModel } from '../models/leaveRequest.model.js';
import { success } from '../utils/apiResponse.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { notificationService } from '../services/notification.service.js';

const baseController = createCrudController(leaveRequestModel, {
	resourceName: 'LeaveRequest',
	withListFilters: true
});

const enumerateDates = (startDate, endDate) => {
	const result = [];
	const cursor = new Date(startDate);
	const end = new Date(endDate);
	while (cursor <= end) {
		result.push(cursor.toISOString().slice(0, 10));
		cursor.setDate(cursor.getDate() + 1);
	}
	return result;
};

const patchExcusedAttendance = async (studentId, startDate, endDate) => {
	const { data: enrollments, error: enrollmentError } = await supabaseAdmin
		.from('enrollments')
		.select('class_id')
		.eq('student_id', studentId)
		.order('enrolled_at', { ascending: false })
		.limit(1);

	if (enrollmentError) throw enrollmentError;
	if (!enrollments?.length) return;

	const classId = enrollments[0].class_id;
	const dates = enumerateDates(startDate, endDate);

	for (const date of dates) {
		const { data: existing } = await supabaseAdmin
			.from('attendance')
			.select('id')
			.eq('student_id', studentId)
			.eq('class_id', classId)
			.eq('date', date)
			.maybeSingle();

		if (existing?.id) {
			const { error: updateError } = await supabaseAdmin
				.from('attendance')
				.update({ status: 'excused', marked_by: null })
				.eq('id', existing.id);
			if (updateError) throw updateError;
		} else {
			const { error: insertError } = await supabaseAdmin.from('attendance').insert({
				student_id: studentId,
				class_id: classId,
				date,
				status: 'excused',
				marked_by: null
			});
			if (insertError) throw insertError;
		}
	}
};

export const leaveRequestController = {
	...baseController,
	list: async (req, res, next) => {
		try {
			const filters = { ...req.query };
			if (req.appUser.role === 'parent' || req.appUser.role === 'student') {
				filters.user_id = req.appUser.id;
			}
			const data = await leaveRequestModel.getAll(filters);
			return success(res, data);
		} catch (error) {
			return next(error);
		}
	},
	create: async (req, res, next) => {
		try {
			const payload = {
				...req.body,
				user_id: req.body.user_id || req.appUser.id,
				status: req.body.status || 'pending'
			};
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
			const payload = {
				...req.body,
				reviewed_by: req.appUser.id,
				reviewed_at: new Date().toISOString()
			};

			const data = await leaveRequestModel.update(req.params.id, payload);

			if (payload.status === 'approved' && (payload.student_id || existing.student_id)) {
				await patchExcusedAttendance(
					payload.student_id || existing.student_id,
					payload.start_date || existing.start_date,
					payload.end_date || existing.end_date
				);
			}

			return success(res, data, 'LeaveRequest updated successfully');
		} catch (error) {
			return next(error);
		}
	}
};
