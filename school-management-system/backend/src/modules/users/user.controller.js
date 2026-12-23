import { success } from '../../shared/utils/apiResponse.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { userModel } from './user.model.js';

const APP_FIELDS = ['full_name', 'email', 'role'];

const buildAppPayload = (payload) =>
  APP_FIELDS.reduce((result, field) => {
    if (payload[field] !== undefined) {
      result[field] = payload[field];
    }
    return result;
  }, {});

const updateAuthUser = async (authUserId, payload, existingUser) => {
  const authPayload = {};

  if (payload.email !== undefined) {
    authPayload.email = payload.email;
  }

  if (payload.password) {
    authPayload.password = payload.password;
  }

  if (payload.full_name !== undefined || payload.role !== undefined) {
    authPayload.user_metadata = {
      full_name: payload.full_name ?? existingUser.full_name,
      role: payload.role ?? existingUser.role
    };
  }

  if (!Object.keys(authPayload).length) {
    return;
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(authUserId, authPayload);
  if (error) {
    throw error;
  }
};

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
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name, role }
      });

      if (authError || !authData?.user) {
        throw authError || new Error('Failed to create auth user');
      }

      try {
        const data = await userModel.create({
          auth_user_id: authData.user.id,
          full_name,
          email,
          role
        });

        return success(res, data, 'User created successfully', 201);
      } catch (error) {
        await supabaseAdmin.auth.admin.deleteUser(authData.user.id).catch(() => {});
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
      await updateAuthUser(existingUser.auth_user_id, req.body, existingUser);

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
      const { error } = await supabaseAdmin.auth.admin.deleteUser(existingUser.auth_user_id);
      if (error) {
        message = 'User deleted from application. Auth account cleanup is still required.';
      }

      return success(res, data, message);
    } catch (error) {
      return next(error);
    }
  }
};
