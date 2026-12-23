export interface ParentRow {
  id: string;
  user_id: string;
  phone: string | null;
  address: string | null;
}

export interface ParentLinkedStudentRow {
  id: string;
  user_id: string;
  student_code: string;
  relationship_type: string;
  users?: {
    full_name: string;
    email: string;
  };
}

export interface ParentStudentLinkResult {
  id?: string;
  parent_id?: string;
  student_id?: string;
  relationship_type?: string;
}

export interface ParentCreatePayload {
  user_id: string;
  phone?: string;
  address?: string;
}
