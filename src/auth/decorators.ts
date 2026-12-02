import {
  createParamDecorator,
  SetMetadata,
  type ExecutionContext,
} from '@nestjs/common';
import type { UserRole, UserSdo } from '../users/user.types.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Skips the global auth guard (login, logout, health check). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Restricts a controller or handler to the given roles. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/** Injects the authenticated user resolved by `AuthGuard`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserSdo => {
    return context.switchToHttp().getRequest().user as UserSdo;
  },
);
