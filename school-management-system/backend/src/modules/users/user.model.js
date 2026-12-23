import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const CONTACT_FIELDS = 'id, full_name, role, email';

export const userModel = {
  ...createCrudModel('users'),

  // Null both when the row is missing and when the lookup fails: login answers either
  // case with the same 403.
  async findByAuthUserId(authUserId) {
    const { data, error } = await supabaseAdmin.from('users').select('*').eq('auth_user_id', authUserId).single();
    return error ? null : data;
  },

  async getSummariesByIds(userIds) {
    const ids = [...new Set((userIds || []).filter(Boolean))];
    if (!ids.length) return [];

    const { data, error } = await supabaseAdmin.from('users').select('id, full_name, role').in('id', ids);
    if (error) throw error;
    return data || [];
  },

  async getContactsExcept(userId) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select(CONTACT_FIELDS)
      .neq('id', userId)
      .order('full_name', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async getAdminContactsExcept(userId) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select(CONTACT_FIELDS)
      .eq('role', 'admin')
      .neq('id', userId);
    if (error) throw error;
    return data || [];
  }
};
