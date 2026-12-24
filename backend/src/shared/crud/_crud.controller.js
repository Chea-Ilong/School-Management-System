import { success } from '../utils/apiResponse.js';

export const createCrudController = (model, options = {}) => {
  const { resourceName = 'Resource', withListFilters = true } = options;

  return {
    list: async (req, res, next) => {
      try {
        const filters = withListFilters ? req.query : {};
        const data = await model.getAll(filters);
        return success(res, data);
      } catch (error) {
        return next(error);
      }
    },

    create: async (req, res, next) => {
      try {
        const data = await model.create(req.body);
        return success(res, data, `${resourceName} created successfully`, 201);
      } catch (error) {
        return next(error);
      }
    },

    getById: async (req, res, next) => {
      try {
        const data = await model.getById(req.params.id);
        return success(res, data);
      } catch (error) {
        return next(error);
      }
    },

    update: async (req, res, next) => {
      try {
        const data = await model.update(req.params.id, req.body);
        return success(res, data, `${resourceName} updated successfully`);
      } catch (error) {
        return next(error);
      }
    },

    remove: async (req, res, next) => {
      try {
        const data = await model.remove(req.params.id);
        return success(res, data, `${resourceName} deleted successfully`);
      } catch (error) {
        return next(error);
      }
    }
  };
};
