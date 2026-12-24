import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { RESERVED_FILTER_KEYS } from '../../shared/utils/filterRows.js';

const base = createCrudModel('calendar_events', null);

const createOrderedQuery = () =>
  supabaseAdmin
    .from('calendar_events')
    .select('*')
    .order('starts_at', { ascending: true })
    .order('created_at', { ascending: false });

export const calendarEventModel = {
  ...base,
  async getAll(filters = {}) {
    let query = createOrderedQuery();

    Object.entries(filters).forEach(([key, value]) => {
      if (!RESERVED_FILTER_KEYS.has(key) && value !== undefined && value !== null && value !== '') {
        query = query.eq(key, value);
      }
    });

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async getVisible(roles, classIds = []) {
    let query = createOrderedQuery().or(`target_role.is.null,target_role.in.(${[].concat(roles).join(',')})`);

    if (classIds.length) {
      query = query.or(`class_id.is.null,class_id.in.(${classIds.join(',')})`);
    } else {
      query = query.is('class_id', null);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }
};
