export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED' | 'PENDING';

export interface RoleSummary {
  publicId: string;
  code: string;
  name: string;
}

export interface AuthUser {
  publicId: string;
  fullName: string;
  email: string | null;
  mobile: string | null;
  status: UserStatus;
  roles: RoleSummary[];
  permissions: string[];
  lastLoginAt: string | null;
}

export interface AuthSessionResponse {
  accessToken: string;
  user: AuthUser;
}
