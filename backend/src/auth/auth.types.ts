export type Role = 'user' | 'admin';
export const ROLES: Role[] = ['user', 'admin'];

export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
}

/** The user object attached to the request by JwtStrategy. */
export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  createdAt: Date;
}
