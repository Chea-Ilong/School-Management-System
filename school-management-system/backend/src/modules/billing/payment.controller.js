import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { paymentModel } from './payment.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { HttpError } from '../../shared/utils/httpError.js';
import { getPagination } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';

const baseController = createCrudController(paymentModel, { resourceName: 'Payment', withListFilters: true });

// Only these columns may be set by a caller; everything else (notably status) is
// derived server-side so a client cannot write its own ledger entry.
const CLIENT_WRITABLE_PAYMENT_FIELDS = ['invoice_id', 'amount', 'payment_method', 'transaction_id'];

const pickPaymentFields = (body = {}) =>
  CLIENT_WRITABLE_PAYMENT_FIELDS.reduce((result, field) => {
    if (body[field] !== undefined) {
      result[field] = body[field];
    }
    return result;
  }, {});

// Nothing previously transitioned an invoice to 'paid' — no trigger in schema.sql and
// no side effect on the payment insert — so a settled invoice stayed 'pending' forever
// and the UI kept offering Pay Now.
const syncInvoiceStatus = async (invoiceId) => {
  if (!invoiceId) return;

  const { data: invoice, error: invoiceError } = await supabaseAdmin
    .from('invoices')
    .select('id, amount, status')
    .eq('id', invoiceId)
    .single();
  if (invoiceError) throw new HttpError(400, invoiceError.message);
  if (invoice.status === 'cancelled') return;

  const { data: payments, error: paymentsError } = await supabaseAdmin
    .from('payments')
    .select('amount')
    .eq('invoice_id', invoiceId)
    .eq('status', 'completed');
  if (paymentsError) throw new HttpError(400, paymentsError.message);

  const settled = (payments || []).reduce((total, row) => total + Number(row.amount || 0), 0);
  const nextStatus = settled >= Number(invoice.amount) ? 'paid' : 'pending';

  if (nextStatus !== invoice.status) {
    const { error } = await supabaseAdmin.from('invoices').update({ status: nextStatus }).eq('id', invoiceId);
    if (error) throw new HttpError(400, error.message);
  }
};

export const paymentController = {
  ...baseController,

  // Overrides the inherited CRUD update so an admin completing a payment settles the
  // invoice too.
  update: async (req, res, next) => {
    try {
      const existing = await paymentModel.getById(req.params.id);
      const data = await paymentModel.update(req.params.id, req.body);
      await syncInvoiceStatus(data.invoice_id || existing.invoice_id);
      return success(res, data, 'Payment updated successfully');
    } catch (err) {
      next(err);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await paymentModel.remove(req.params.id);
      await syncInvoiceStatus(data.invoice_id);
      return success(res, data, 'Payment deleted successfully');
    } catch (err) {
      next(err);
    }
  },

  // Overrides the generic CRUD list, which returned every payment in the school.
  list: async (req, res, next) => {
    try {
      const { limit, offset, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'payment_date',
        allowedSortBy: ['payment_date', 'created_at', 'amount', 'status']
      });

      let query = supabaseAdmin.from('payments').select('*, invoices(*)', { count: 'exact' });

      const scopeUserIds = await accessService.getBillingScopeUserIds(req.appUser);
      if (scopeUserIds) {
        const { data: invoices, error: invoiceError } = await supabaseAdmin
          .from('invoices')
          .select('id')
          .in('user_id', scopeUserIds);
        if (invoiceError) throw new HttpError(400, invoiceError.message);

        const invoiceIds = (invoices || []).map((invoice) => invoice.id);
        if (!invoiceIds.length) {
          return success(res, { data: [], count: 0, page: 1, limit });
        }
        query = query.in('invoice_id', invoiceIds);
      }

      if (req.query.status) query = query.eq('status', req.query.status);

      const { data, count, error } = await query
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

  getById: async (req, res, next) => {
    try {
      const payment = await accessService.ensureCanAccessPayment(req.appUser, req.params.id);
      return success(res, payment);
    } catch (err) {
      next(err);
    }
  },

  // Overrides the generic CRUD create, which inserted req.body verbatim and let any
  // authenticated user post a completed payment against any invoice in the school.
  create: async (req, res, next) => {
    try {
      const payload = pickPaymentFields(req.body);

      if (!payload.invoice_id) {
        throw new HttpError(400, 'invoice_id is required');
      }

      const invoice = await accessService.ensureCanAccessInvoice(req.appUser, payload.invoice_id);

      const amount = Number(payload.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new HttpError(400, 'amount must be a positive number');
      }
      if (amount > Number(invoice.amount)) {
        throw new HttpError(400, 'amount cannot exceed the invoice total');
      }
      payload.amount = amount;

      // A client may record an intent to pay, never a settled payment. Only an admin
      // (or a future gateway webhook) may move a payment to 'completed'.
      payload.status = req.appUser.role === 'admin' ? req.body.status || 'completed' : 'pending';

      const data = await paymentModel.create(payload);
      await syncInvoiceStatus(data.invoice_id);
      return success(res, data, 'Payment created successfully', 201);
    } catch (err) {
      next(err);
    }
  },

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
