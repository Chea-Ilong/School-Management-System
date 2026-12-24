export interface UserRow {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'teacher' | 'student' | 'parent';
}

export interface UserCreatePayload {
  full_name: string;
  email: string;
  password: string;
  role: UserRow['role'];
}
