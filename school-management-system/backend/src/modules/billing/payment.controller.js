import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { invoiceModel } from './invoice.model.js';
import { paymentModel } from './payment.model.js';
import { paymentService } from './payment.service.js';
import { HttpError } from '../../shared/utils/httpError.js';
import { getPagination, toOffsetPage } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { parentModel } from '../parents/parent.model.js';

const PAGINATION_OPTIONS = {
  defaultSortBy: 'payment_date',
  allowedSortBy: ['payment_date', 'created_at', 'amount', 'status']
};

const emptyPage = (limit) => ({ data: [], count: 0, page: 1, limit });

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

export const paymentController = {
  ...baseController,

  // Overrides the inherited CRUD update so an admin completing a payment settles the
  // invoice too.
  update: async (req, res, next) => {
    try {
      const existing = await paymentModel.getById(req.params.id);
      const data = await paymentModel.update(req.params.id, req.body);
      await paymentService.syncInvoiceStatus(data.invoice_id || existing.invoice_id);
      return success(res, data, 'Payment updated successfully');
    } catch (err) {
      next(err);
    }
  },

  remove: async (req, res, next) => {
    try {
      const data = await paymentModel.remove(req.params.id);
      await paymentService.syncInvoiceStatus(data.invoice_id);
      return success(res, data, 'Payment deleted successfully');
    } catch (err) {
      next(err);
    }
  },

  // Overrides the generic CRUD list, which returned every payment in the school.
  list: async (req, res, next) => {
    try {
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const scopeUserIds = await accessService.getBillingScopeUserIds(req.appUser);
      const invoiceIds = scopeUserIds ? await invoiceModel.getIdsByUserIds(scopeUserIds) : null;
      if (invoiceIds && !invoiceIds.length) {
        return success(res, emptyPage(pagination.limit));
      }

      const page = await paymentModel.getPage({ invoiceIds, status: req.query.status }, pagination);
      return success(res, toOffsetPage(page, pagination));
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
      await paymentService.syncInvoiceStatus(data.invoice_id);
      return success(res, data, 'Payment created successfully', 201);
    } catch (err) {
      next(err);
    }
  },

  async adminList(req, res, next) {
    try {
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const page = await paymentModel.getPage({}, pagination);
      return success(res, toOffsetPage(page, pagination));
    } catch (err) {
      next(err);
    }
  },

  async parentList(req, res, next) {
    try {
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const userIds = await parentModel.getHouseholdUserIds(req.appUser.id);
      // A failed invoice lookup has always shown an empty list here, not an error.
      const invoiceIds = await invoiceModel.getIdsByUserIds(userIds).catch(() => []);
      if (!invoiceIds.length) {
        return success(res, emptyPage(pagination.limit));
      }

      const page = await paymentModel.getPage({ invoiceIds }, pagination);
      return success(res, toOffsetPage(page, pagination));
    } catch (err) {
      next(err);
    }
  }
};
