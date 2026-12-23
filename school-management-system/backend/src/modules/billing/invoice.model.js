import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { assertQuerySucceeded } from '../../shared/utils/httpError.js';

export const invoiceModel = {
  ...createCrudModel('invoices'),

  // userIds confines the page to those accounts; null means unrestricted, so only an
  // admin caller may pass it.
  async getPage({ userIds = null, userId = null, status = null, withUser = false }, pagination) {
    const { limit, offset, cursor, sortBy, sortOrder } = pagination;
    let query = supabaseAdmin
      .from('invoices')
      .select(withUser ? '*, users(full_name, email)' : '*', { count: 'exact' });

    if (userIds) query = query.in('user_id', userIds);
    if (userId) query = query.eq('user_id', userId);
    if (status) query = query.eq('status', status);
    if (cursor) query = query.lt('created_at', cursor);

    const { data, count, error } = await query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + limit - 1);
    assertQuerySucceeded(error);
    return { data, count };
  },

  async getIdsByUserIds(userIds) {
    const { data, error } = await supabaseAdmin.from('invoices').select('id').in('user_id', userIds);
    assertQuerySucceeded(error);
    return (data || []).map((invoice) => invoice.id);
  },

  async getSettlementFields(id) {
    const { data, error } = await supabaseAdmin
      .from('invoices')
      .select('id, amount, status')
      .eq('id', id)
      .single();
    assertQuerySucceeded(error);
    return data;
  },

  async setStatus(id, status) {
    const { error } = await supabaseAdmin.from('invoices').update({ status }).eq('id', id);
    assertQuerySucceeded(error);
  }
};
