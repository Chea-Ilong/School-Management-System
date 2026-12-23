import { success } from '../../shared/utils/apiResponse.js';
import { authAccountService } from './authAccount.service.js';
import { userModel } from './user.model.js';

const APP_FIELDS = ['full_name', 'email', 'role'];

const buildAppPayload = (payload) =>
  APP_FIELDS.reduce((result, field) => {
    if (payload[field] !== undefined) {
      result[field] = payload[field];
    }
    return result;
  }, {});

export const userController = {
  list: async (req, res, next) => {
    try {
      const data = await userModel.getAll(req.query);
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const { full_name, email, password, role } = req.body;
      const authUser = await authAccountService.create({ full_name, email, password, role });

      try {
        const data = await userModel.create({
          auth_user_id: authUser.id,
          full_name,
          email,
          role
        });

        return success(res, data, 'User created successfully', 201);
      } catch (error) {
        await authAccountService.remove(authUser.id).catch(() => {});
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const data = await userModel.getById(req.params.id);
      return success(res, data);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const existingUser = await userModel.getById(req.params.id);
      await authAccountService.update(existingUser, req.body);

      const payload = buildAppPayload(req.body);
      const data = Object.keys(payload).length ? await userModel.update(req.params.id, payload) : existingUser;
      return success(res, data, 'User updated successfully');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const existingUser = await userModel.getById(req.params.id);
      const data = await userModel.remove(req.params.id);

      let message = 'User deleted successfully';
      const { error } = await authAccountService.remove(existingUser.auth_user_id);
      if (error) {
        message = 'User deleted from application. Auth account cleanup is still required.';
      }

      return success(res, data, message);
    } catch (error) {
      return next(error);
    }
  }
};
