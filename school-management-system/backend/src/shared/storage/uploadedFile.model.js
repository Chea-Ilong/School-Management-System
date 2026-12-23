import { createCrudModel } from '../crud/_base.model.js';
import { supabaseAdmin } from '../config/supabaseClient.js';

const base = createCrudModel('uploaded_files');

export const uploadedFileModel = {
  ...base,
  async getByEntity(entityType, entityId) {
    return this.getByEntityIds(entityType, [entityId]);
  },

  async getByEntityIds(entityType, entityIds) {
    if (!entityIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('uploaded_files')
      .select('*')
      .eq('entity_type', entityType)
      .in('entity_id', entityIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
