import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AUTH_COOKIE, readCookie } from '../common/cookies.js';
import { UsersService } from '../users/users.service.js';
import { IS_PUBLIC_KEY } from './decorators.js';
import { TokenService } from './token.service.js';

function extractToken(request: Request): string | undefined {
  const header = request.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return readCookie(request.headers.cookie, AUTH_COOKIE);
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = extractToken(request);
    if (!token) throw new UnauthorizedException('No autenticado');

    const payload = this.tokens.verify(token);
    if (!payload) throw new UnauthorizedException('Sesión expirada');

    const user = this.users.findById(payload.sub);
    if (!user || !user.active) {
      throw new UnauthorizedException('Usuario no válido');
    }

    (request as Request & { user?: unknown }).user = user;
    return true;
  }
}
