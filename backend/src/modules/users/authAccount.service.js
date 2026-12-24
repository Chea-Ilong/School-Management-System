import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

// The Supabase Auth account behind each public.users row.
export const authAccountService = {
  async create({ full_name, email, password, role }) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role }
    });

    if (error || !data?.user) {
      throw error || new Error('Failed to create auth user');
    }
    return data.user;
  },

  async update(existingUser, changes) {
    const payload = {};

    if (changes.email !== undefined) {
      payload.email = changes.email;
    }
    if (changes.password) {
      payload.password = changes.password;
    }
    if (changes.full_name !== undefined || changes.role !== undefined) {
      payload.user_metadata = {
        full_name: changes.full_name ?? existingUser.full_name,
        role: changes.role ?? existingUser.role
      };
    }

    if (!Object.keys(payload).length) return;

    const { error } = await supabaseAdmin.auth.admin.updateUserById(existingUser.auth_user_id, payload);
    if (error) throw error;
  },

  // Returns { error } instead of throwing: callers finish even when cleanup fails.
  remove(authUserId) {
    return supabaseAdmin.auth.admin.deleteUser(authUserId);
  },

  // Best effort: public.users is the source of truth, so a failed sync is ignored.
  async syncDisplayName(user, fullName) {
    await supabaseAdmin.auth.admin.updateUserById(user.auth_user_id, {
      user_metadata: { full_name: fullName, role: user.role }
    });
  }
};
