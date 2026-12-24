import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { assertQuerySucceeded } from '../../shared/utils/httpError.js';

export const paymentModel = {
  ...createCrudModel('payments'),

  // invoiceIds confines the page to those invoices; null means unrestricted, so only an
  // admin caller may pass it.
  async getPage({ invoiceIds = null, status = null }, { limit, offset, sortBy, sortOrder }) {
    let query = supabaseAdmin.from('payments').select('*, invoices(*)', { count: 'exact' });

    if (invoiceIds) query = query.in('invoice_id', invoiceIds);
    if (status) query = query.eq('status', status);

    const { data, count, error } = await query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + limit - 1);
    assertQuerySucceeded(error);
    return { data, count };
  },

  async getCompletedTotal(invoiceId) {
    const { data, error } = await supabaseAdmin
      .from('payments')
      .select('amount')
      .eq('invoice_id', invoiceId)
      .eq('status', 'completed');
    assertQuerySucceeded(error);
    return (data || []).reduce((total, row) => total + Number(row.amount || 0), 0);
  }
};
