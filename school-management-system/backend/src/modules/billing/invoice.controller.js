import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { invoiceModel } from './invoice.model.js';
import { HttpError } from '../../shared/utils/httpError.js';
import { getPagination, toCursorPage } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { accessService } from '../../shared/access/access.service.js';
import { parentModel } from '../parents/parent.model.js';

const PAGINATION_OPTIONS = {
  defaultSortBy: 'created_at',
  allowedSortBy: ['created_at', 'due_date', 'status', 'amount']
};

const baseController = createCrudController(invoiceModel, { resourceName: 'Invoice', withListFilters: true });

export const invoiceController = {
  ...baseController,

  // Overrides the generic CRUD getById, which had no ownership check at all.
  getById: async (req, res, next) => {
    try {
      const invoice = await accessService.ensureCanAccessInvoice(req.appUser, req.params.id);
      return success(res, invoice);
    } catch (error) {
      return next(error);
    }
  },

  list: async (req, res, next) => {
    try {
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const { user_id: userId, status } = req.query;

      // Non-admins are confined to their own billing scope BEFORE any client filter
      // is applied, so ?user_id= can only ever narrow within that scope.
      const scopeUserIds = await accessService.getBillingScopeUserIds(req.appUser);
      if (scopeUserIds && userId && !scopeUserIds.includes(userId)) {
        throw new HttpError(403, 'You can only access invoices billed to your own account');
      }

      const scope = scopeUserIds ? { userIds: userId ? [userId] : scopeUserIds } : { userId };
      const page = await invoiceModel.getPage({ ...scope, status }, pagination);
      return success(res, toCursorPage(page, pagination));
    } catch (err) {
      next(err);
    }
  },

  async adminList(req, res, next) {
    try {
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const page = await invoiceModel.getPage({ withUser: true }, pagination);
      return success(res, toCursorPage(page, pagination));
    } catch (err) {
      next(err);
    }
  },

  async parentList(req, res, next) {
    try {
      const userIds = await parentModel.getHouseholdUserIds(req.appUser.id);
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const page = await invoiceModel.getPage({ userIds, withUser: true }, pagination);
      return success(res, toCursorPage(page, pagination));
    } catch (err) {
      next(err);
    }
  }
};
