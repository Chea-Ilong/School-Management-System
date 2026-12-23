import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { success } from '../../shared/utils/apiResponse.js';
import { getPagination } from '../../shared/utils/pagination.js';
import { assetModel } from './asset.model.js';

// Safe to inherit the unscoped single-row handlers: the whole router is admin-only.
export const assetController = {
  ...createCrudController(assetModel, { resourceName: 'Asset' }),

  list: async (req, res, next) => {
    try {
      const { data, count } = await assetModel.getPage(getPagination(req));
      return success(res, {
        data,
        count,
        nextCursor: data.length > 0 ? data[data.length - 1].created_at : null
      });
    } catch (err) {
      return next(err);
    }
  },

  assignAsset: async (req, res, next) => {
    try {
      const data = await assetModel.assign(req.params.id, req.body);
      return success(res, data, 'Asset assigned successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
};
