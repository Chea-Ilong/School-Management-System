import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { success } from '../../shared/utils/apiResponse.js';
import { HttpError } from '../../shared/utils/httpError.js';
import { getPagination } from '../../shared/utils/pagination.js';

export const assetController = {
  list: async (req, res, next) => {
    try {
      const { limit, offset, cursor } = getPagination(req);
      let query = supabaseAdmin.from('assets').select('*', { count: 'exact' });

      if (cursor) query = query.lt('created_at', cursor);
      query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

      const { data, count, error } = await query;
      if (error) throw new HttpError(400, error.message);
      
      return success(res, { data, count, nextCursor: data.length > 0 ? data[data.length - 1].created_at : null });
    } catch (err) {
      next(err);
    }
  },

  getById: async (req, res, next) => {
    try {
      const { data, error } = await supabaseAdmin.from('assets').select('*').eq('id', req.params.id).single();
      if (error) throw new HttpError(404, 'Asset not found');
      return success(res, data);
    } catch (err) {
      next(err);
    }
  },

  create: async (req, res, next) => {
    try {
      const { data, error } = await supabaseAdmin.from('assets').insert([req.body]).select().single();
      if (error) throw new HttpError(400, error.message);
      return success(res, data, 'Asset created successfully', 201);
    } catch (err) {
      next(err);
    }
  },

  update: async (req, res, next) => {
    try {
      const { data, error } = await supabaseAdmin.from('assets').update(req.body).eq('id', req.params.id).select().single();
      if (error) throw new HttpError(400, error.message);
      return success(res, data, 'Asset updated successfully');
    } catch (err) {
      next(err);
    }
  },

  remove: async (req, res, next) => {
    try {
      const { data, error } = await supabaseAdmin.from('assets').delete().eq('id', req.params.id).select().single();
      if (error) throw new HttpError(400, error.message);
      return success(res, data, 'Asset deleted successfully');
    } catch (err) {
      next(err);
    }
  },
  
  assignAsset: async (req, res, next) => {
    try {
      const { user_id, assignment_date, return_date } = req.body;
      const { data, error } = await supabaseAdmin.from('asset_assignments').insert([{
        asset_id: req.params.id,
        user_id,
        assignment_date,
        return_date,
        status: 'assigned'
      }]).select().single();
      if (error) throw new HttpError(400, error.message);
      return success(res, data, 'Asset assigned successfully', 201);
    } catch (err) {
      next(err);
    }
  }
};