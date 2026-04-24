import { createCrudController } from './_crud.controller.js';
import { paymentModel } from '../models/payment.model.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { HttpError } from '../utils/httpError.js';
import { getPagination } from '../utils/pagination.js';
import { success } from '../utils/apiResponse.js';

const baseController = createCrudController(paymentModel, { resourceName: 'Payment', withListFilters: true });

export const paymentController = {
  ...baseController,

  async adminList(req, res, next) {
    try {
      const { limit, offset, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'payment_date',
        allowedSortBy: ['payment_date', 'created_at', 'amount', 'status']
      });
      const { data, count, error } = await supabaseAdmin
        .from('payments')
        .select('*, invoices(*)', { count: 'exact' })
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range(offset, offset + limit - 1);
      if (error) throw new HttpError(400, error.message);
      return success(res, {
        data,
        count,
        page: Math.floor(offset / limit) + 1,
        limit
      });
    } catch (err) {
      next(err);
    }
  },

  async parentList(req, res, next) {
    try {
      const user = req.appUser;
      
      const { data: parent } = await supabaseAdmin.from('parents').select('id').eq('user_id', user.id).single();
      
      let userIds = [user.id];

      if (parent) {
        const { data: students } = await supabaseAdmin.from('student_parents').select('student_id').eq('parent_id', parent.id);
        if (students && students.length > 0) {
           const studentIds = students.map(s => s.student_id);
           const { data: studentUsers } = await supabaseAdmin.from('students').select('user_id').in('id', studentIds);
           if (studentUsers) {
              userIds = userIds.concat(studentUsers.map(su => su.user_id));
           }
        }
      }

      const { data: invoices } = await supabaseAdmin.from('invoices').select('id').in('user_id', userIds);
      const invoiceIds = invoices ? invoices.map(i => i.id) : [];

      if (invoiceIds.length === 0) {
         const { limit } = getPagination(req, {
           defaultSortBy: 'payment_date',
           allowedSortBy: ['payment_date', 'created_at', 'amount', 'status']
         });
         return success(res, { data: [], count: 0, page: 1, limit });
      }

      const { limit, offset, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'payment_date',
        allowedSortBy: ['payment_date', 'created_at', 'amount', 'status']
      });
      const { data, count, error } = await supabaseAdmin
        .from('payments')
        .select('*, invoices(*)', { count: 'exact' })
        .in('invoice_id', invoiceIds)
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range(offset, offset + limit - 1);
      if (error) throw new HttpError(400, error.message);
      return success(res, {
        data,
        count,
        page: Math.floor(offset / limit) + 1,
        limit
      });
    } catch (err) {
      next(err);
    }
  }
};

