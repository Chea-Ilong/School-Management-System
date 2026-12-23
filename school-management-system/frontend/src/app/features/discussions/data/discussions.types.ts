export interface DiscussionMessageRow {
  id: string;
  thread_id: string;
  message: string;
  created_by_user_id: string;
  created_by_role: 'admin' | 'teacher' | 'student';
  created_at: string;
}

export interface DiscussionThreadRow {
  id: string;
  class_subject_id: string;
  title: string;
  body: string | null;
  created_by_user_id: string;
  created_by_role: 'admin' | 'teacher' | 'student';
  locked: boolean;
  created_at: string;
  messages?: DiscussionMessageRow[];
}
