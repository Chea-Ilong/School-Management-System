import { invoiceModel } from './invoice.model.js';
import { paymentModel } from './payment.model.js';

export const paymentService = {
  // Nothing previously transitioned an invoice to 'paid' — no trigger in schema.sql and
  // no side effect on the payment insert — so a settled invoice stayed 'pending' forever
  // and the UI kept offering Pay Now.
  async syncInvoiceStatus(invoiceId) {
    if (!invoiceId) return;

    const invoice = await invoiceModel.getSettlementFields(invoiceId);
    if (invoice.status === 'cancelled') return;

    const settled = await paymentModel.getCompletedTotal(invoiceId);
    const nextStatus = settled >= Number(invoice.amount) ? 'paid' : 'pending';

    if (nextStatus !== invoice.status) {
      await invoiceModel.setStatus(invoiceId, nextStatus);
    }
  }
};
