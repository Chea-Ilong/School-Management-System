export interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  target_role: 'admin' | 'teacher' | 'student' | 'parent' | null;
}

export interface ChildAnnouncement {
  id: string;
  title: string;
  created_at: string;
  target_role?: string;
  content: string;
}
