export type UserRole = 'admin' | 'teacher' | 'student';

export interface AppUser {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
}
