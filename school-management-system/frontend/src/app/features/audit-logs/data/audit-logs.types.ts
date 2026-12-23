export interface AuditLogRow {
  id: string;
  actor_user_id: string | null;
  actor_role: 'admin' | 'teacher' | 'student' | 'parent' | null;
  action: string;
  resource: string;
  resource_id: string | null;
  path: string;
  status_code: number;
  success: boolean;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AuditLogFilters {
  page?: number;
  limit?: number;
  actor_role?: string;
  action?: string;
  resource?: string;
  success?: string;
  start_date?: string;
  end_date?: string;
}
