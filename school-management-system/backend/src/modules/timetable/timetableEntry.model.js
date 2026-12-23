import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('timetable_entries', null);

const createOrderedQuery = () =>
  supabaseAdmin
    .from('timetable_entries')
    .select('*')
    .order('day_of_week', { ascending: true })
    .order('start_time', { ascending: true })
    .order('created_at', { ascending: false });

export const timetableEntryModel = {
  ...base,
  async getAll(filters = {}) {
    let query = createOrderedQuery();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query = query.eq(key, value);
      }
    });

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async getByClassSubjectIds(classSubjectIds) {
    if (!classSubjectIds.length) return [];

    const { data, error } = await createOrderedQuery().in('class_subject_id', classSubjectIds);

    if (error) throw error;
    return data;
  }
};
