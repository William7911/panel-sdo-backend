export type UserRole = 'admin' | 'user';

/** Internal record. Never returned by a controller. */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  passwordHash: string;
}

/** Service Data Object exposed by the API. */
export interface UserSdo {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export function toUserSdo(user: UserRecord): UserSdo {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}
