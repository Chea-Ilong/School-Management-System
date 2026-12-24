import { Invoice } from './invoice';

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  status: 'pending' | 'completed' | 'failed';
  transaction_id?: string;
  created_at?: string;
  invoices?: Invoice;
}
