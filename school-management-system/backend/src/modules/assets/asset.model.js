import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { HttpError, assertQuerySucceeded } from '../../shared/utils/httpError.js';

export const assetModel = {
  async getPage({ limit, offset, cursor }) {
    let query = supabaseAdmin.from('assets').select('*', { count: 'exact' });
    if (cursor) query = query.lt('created_at', cursor);

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    assertQuerySucceeded(error);
    return { data, count };
  },

  async getById(id) {
    const { data, error } = await supabaseAdmin.from('assets').select('*').eq('id', id).single();
    if (error) throw new HttpError(404, 'Asset not found');
    return data;
  },

  async create(payload) {
    const { data, error } = await supabaseAdmin.from('assets').insert([payload]).select().single();
    assertQuerySucceeded(error);
    return data;
  },

  async update(id, payload) {
    const { data, error } = await supabaseAdmin.from('assets').update(payload).eq('id', id).select().single();
    assertQuerySucceeded(error);
    return data;
  },

  async remove(id) {
    const { data, error } = await supabaseAdmin.from('assets').delete().eq('id', id).select().single();
    assertQuerySucceeded(error);
    return data;
  },

  async assign(assetId, { user_id, assignment_date, return_date }) {
    const { data, error } = await supabaseAdmin
      .from('asset_assignments')
      .insert([{ asset_id: assetId, user_id, assignment_date, return_date, status: 'assigned' }])
      .select()
      .single();
    assertQuerySucceeded(error);
    return data;
  }
};
