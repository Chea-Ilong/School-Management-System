import { success } from '../../shared/utils/apiResponse.js';
import { supabaseAnon } from '../../shared/config/supabaseClient.js';
import { studentModel } from '../students/student.model.js';
import { teacherModel } from '../teachers/teacher.model.js';
import { authAccountService } from '../users/authAccount.service.js';
import { userModel } from '../users/user.model.js';

export const authController = {
  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' });
      }

      const { data: signInData, error: signInError } = await supabaseAnon.auth.signInWithPassword({
        email,
        password
      });

      if (signInError || !signInData?.user || !signInData.session?.access_token) {
        return res.status(401).json({ success: false, message: signInError?.message || 'Invalid credentials' });
      }

      const appUser = await userModel.findByAuthUserId(signInData.user.id);

      if (!appUser) {
        return res.status(403).json({
          success: false,
          message: 'Application user profile not found. Insert a row into public.users with auth_user_id from Supabase Auth.',
          data: {
            auth_user_id: signInData.user.id,
            email: signInData.user.email
          }
        });
      }

      return success(
        res,
        {
          token: signInData.session.access_token,
          appUser
        },
        'Login successful'
      );
    } catch (error) {
      return next(error);
    }
  },

  me: async (req, res, next) => {
    try {
      let profile = null;
      if (req.appUser.role === 'student') {
        profile = await studentModel.getByUserId(req.appUser.id);
      } else if (req.appUser.role === 'teacher') {
        profile = await teacherModel.getByUserId(req.appUser.id);
      }

      return success(res, {
        authUser: req.authUser,
        appUser: req.appUser,
        profile
      });
    } catch (error) {
      return next(error);
    }
  },

  logout: async (req, res, next) => {
    try {
      return success(res, null, 'Logout successful');
    } catch (error) {
      return next(error);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const { full_name } = req.body;
      const user = req.appUser;
      
      if (!full_name) {
        return res.status(400).json({ success: false, message: 'Valid full_name is required' });
      }

      const updated = await userModel.update(user.id, { full_name });

      await authAccountService.syncDisplayName(user, full_name);

      return success(res, updated, 'Profile updated successfully');
    } catch (error) {
      return next(error);
    }
  }
};
