import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { HttpError, assertQuerySucceeded } from '../../shared/utils/httpError.js';

const closeOpenAssignments = async (assetId, details, exceptId = null) => {
  let query = supabaseAdmin
    .from('asset_assignments')
    .update({ ...details, status: 'returned', return_date: new Date().toISOString() })
    .eq('asset_id', assetId)
    .in('status', ['active', 'overdue']);
  if (exceptId) query = query.neq('id', exceptId);

  const { data, error } = await query.select('id');
  assertQuerySucceeded(error);
  return data;
};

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

  // The new row goes in first: if it is rejected, the current assignment stays open.
  async assign(assetId, { user_id, assigned_date, due_date, assigned_by }) {
    const { data, error } = await supabaseAdmin
      .from('asset_assignments')
      // Not in a list: that would send a missing assigned_date as null instead of using the default.
      .insert({ asset_id: assetId, user_id, assigned_date, due_date, assigned_by, status: 'active' })
      .select()
      .single();
    assertQuerySucceeded(error);

    await closeOpenAssignments(assetId, {}, data.id);
    await assetModel.update(assetId, { status: 'assigned' });
    return data;
  },

  async returnToStock(asset, { condition_on_return }) {
    const closed = await closeOpenAssignments(asset.id, { condition_on_return });
    if (!closed.length && asset.status !== 'assigned') throw new HttpError(409, 'This asset is not assigned to anyone');

    // An asset marked lost or in maintenance meanwhile keeps that status.
    return asset.status === 'assigned' ? assetModel.update(asset.id, { status: 'available' }) : asset;
  }
};
