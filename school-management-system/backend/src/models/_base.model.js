import { supabaseAdmin } from '../config/supabaseClient.js';

const RESERVED_FILTER_KEYS = new Set(['page', 'limit', 'sortBy', 'sortOrder', 'cursor', 'q']);

export const createCrudModel = (tableName, defaultOrder = 'created_at') => ({
  async getAll(filters = {}) {
    const page = Number.parseInt(filters.page, 10);
    const requestedLimit = Number.parseInt(filters.limit, 10);
    const hasPagination = Number.isFinite(page) && page > 0 && Number.isFinite(requestedLimit) && requestedLimit > 0;
    const limit = Math.min(Math.max(requestedLimit || 10, 1), 100);
    const offset = hasPagination ? (page - 1) * limit : 0;
    const sortBy = filters.sortBy || defaultOrder;
    const sortOrder = String(filters.sortOrder || 'desc').toLowerCase() === 'asc';

    let query = supabaseAdmin.from(tableName).select('*', { count: hasPagination ? 'exact' : undefined });

    Object.entries(filters).forEach(([key, value]) => {
      if (RESERVED_FILTER_KEYS.has(key)) {
        return;
      }
      if (value !== undefined && value !== null && value !== '') {
        query = query.eq(key, value);
      }
    });

    if (sortBy) {
      query = query.order(sortBy, { ascending: sortOrder });
    }

    if (hasPagination) {
      query = query.range(offset, offset + limit - 1);
    }

    const { data, count, error } = await query;
    if (error) throw error;

    if (!hasPagination) {
      return data;
    }

    return {
      rows: data,
      meta: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / limit))
      }
    };
  },

  async getById(id) {
    const { data, error } = await supabaseAdmin.from(tableName).select('*').eq('id', id).single();
    if (error) throw error;
    return data;
  },

  async create(payload) {
    const { data, error } = await supabaseAdmin.from(tableName).insert(payload).select('*').single();
    if (error) throw error;
    return data;
  },

  async update(id, payload) {
    const { data, error } = await supabaseAdmin.from(tableName).update(payload).eq('id', id).select('*').single();
    if (error) throw error;
    return data;
  },

  async remove(id) {
    const { data, error } = await supabaseAdmin.from(tableName).delete().eq('id', id).select('*').single();
    if (error) throw error;
    return data;
  }
});
