import { createCrudController } from './_crud.controller.js';
import { invoiceModel } from '../models/invoice.model.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { HttpError } from '../utils/httpError.js';
import { getPagination } from '../utils/pagination.js';
import { success } from '../utils/apiResponse.js';

const baseController = createCrudController(invoiceModel, { resourceName: 'Invoice', withListFilters: true });

export const invoiceController = {
  ...baseController,

  list: async (req, res, next) => {
    try {
      const { limit, offset, cursor, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'created_at',
        allowedSortBy: ['created_at', 'due_date', 'status', 'amount']
      });
      let query = supabaseAdmin.from('invoices').select('*', { count: 'exact' });

      if (req.query.user_id) query = query.eq('user_id', req.query.user_id);
      if (req.query.status) query = query.eq('status', req.query.status);
      
      if (cursor) {
        query = query.lt('created_at', cursor);
      }
      
      query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(offset, offset + limit - 1);
      
      const { data, count, error } = await query;
      if (error) throw new HttpError(400, error.message);
      
      return success(res, {
        data,
        count,
        page: Math.floor(offset / limit) + 1,
        limit,
        nextCursor: data.length > 0 ? data[data.length - 1].created_at : null
      });
    } catch (err) {
      next(err);
    }
  },

  async adminList(req, res, next) {
    try {
      const { limit, offset, cursor, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'created_at',
        allowedSortBy: ['created_at', 'due_date', 'status', 'amount']
      });
      let query = supabaseAdmin.from('invoices').select('*, users(first_name, last_name, email)', { count: 'exact' });
      
      if (cursor) {
        query = query.lt('created_at', cursor);
      }
      
      query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(offset, offset + limit - 1);

      const { data, count, error } = await query;
      if (error) throw new HttpError(400, error.message);
      
      return success(res, {
        data,
        count,
        page: Math.floor(offset / limit) + 1,
        limit,
        nextCursor: data.length > 0 ? data[data.length - 1].created_at : null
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

      const { limit, offset, cursor, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'created_at',
        allowedSortBy: ['created_at', 'due_date', 'status', 'amount']
      });
      let query = supabaseAdmin.from('invoices').select('*, users(first_name, last_name, email)', { count: 'exact' }).in('user_id', userIds);
      
      if (cursor) {
        query = query.lt('created_at', cursor);
      }
      
      query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(offset, offset + limit - 1);

      const { data, count, error } = await query;
      if (error) throw new HttpError(400, error.message);
      return success(res, {
        data,
        count,
        page: Math.floor(offset / limit) + 1,
        limit,
        nextCursor: data.length > 0 ? data[data.length - 1].created_at : null
      });
    } catch (err) {
      next(err);
    }
  }
};

