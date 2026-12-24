export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read?: boolean;
  read_at?: string | null;
  created_at: string;
  type?: string;
  link?: string;
}
