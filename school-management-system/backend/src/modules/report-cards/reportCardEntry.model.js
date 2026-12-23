import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('report_card_entries');

export const reportCardEntryModel = {
  ...base,
  async getByReportCardIds(reportCardIds) {
    if (!reportCardIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('report_card_entries')
      .select('*')
      .in('report_card_id', reportCardIds)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  },

  async replaceForReportCard(reportCardId, entries) {
    const { error: deleteError } = await supabaseAdmin.from('report_card_entries').delete().eq('report_card_id', reportCardId);
    if (deleteError) throw deleteError;

    if (!entries.length) return [];

    const { data, error } = await supabaseAdmin
      .from('report_card_entries')
      .insert(entries.map((entry) => ({ ...entry, report_card_id: reportCardId })))
      .select('*');

    if (error) throw error;
    return data;
  }
};
