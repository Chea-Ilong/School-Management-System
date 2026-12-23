import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('discussion_threads');

export const discussionThreadModel = {
  ...base,
  async getByClassSubjectIds(classSubjectIds) {
    if (!classSubjectIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('discussion_threads')
      .select('*')
      .in('class_subject_id', classSubjectIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
