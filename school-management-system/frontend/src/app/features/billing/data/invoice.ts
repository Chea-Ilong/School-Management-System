export interface Invoice {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  due_date: string;
  description?: string;
  created_at?: string;
  users?: { full_name: string; email: string };
}
