import { AppUser } from './user.model';

export interface SessionState {
  token: string | null;
  appUser: AppUser | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}
