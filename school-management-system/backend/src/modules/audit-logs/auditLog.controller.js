import { success } from '../../shared/utils/apiResponse.js';
import { getPagination } from '../../shared/utils/pagination.js';
import { auditLogModel } from './auditLog.model.js';

export const auditLogController = {
  list: async (req, res, next) => {
    try {
      const { limit, offset } = getPagination(req);
      const { rows, total } = await auditLogModel.getPage(req.query, { limit, offset });

      return success(
        res,
        {
          rows,
          meta: {
            page: Math.floor(offset / limit) + 1,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit))
          }
        },
        'Audit logs fetched successfully'
      );
    } catch (error) {
      return next(error);
    }
  }
};
