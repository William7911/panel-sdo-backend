import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AUTH_COOKIE, authCookieOptions } from '../common/cookies.js';
import { sdo } from '../common/sdo.js';
import { AuthService } from './auth.service.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type LoginInput,
  type RegisterInput,
  type UpdateProfileInput,
} from './auth.schemas.js';
import { CurrentUser, Public } from './decorators.js';
import type { UserSdo } from '../users/user.types.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = this.auth.login(body.email, body.password);
    response.cookie(AUTH_COOKIE, result.token, authCookieOptions());
    return sdo(result);
  }

  @Public()
  @Post('register')
  register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = this.auth.register(body);
    response.cookie(AUTH_COOKIE, result.token, authCookieOptions());
    return sdo(result);
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(
    @Res({ passthrough: true }) response: Response,
    @CurrentUser() user: UserSdo | undefined,
  ) {
    response.clearCookie(AUTH_COOKIE, { path: '/' });
    if (user) this.auth.logout(user.email);
    return sdo({ ok: true });
  }

  @Get('me')
  me(@CurrentUser() user: UserSdo) {
    return sdo({ user });
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: UserSdo,
    @Body({ schema: updateProfileSchema }) body: UpdateProfileInput,
  ) {
    return sdo({ user: this.auth.updateProfile(user.id, body) });
  }

  @Post('me/password')
  @HttpCode(200)
  changePassword(
    @CurrentUser() user: UserSdo,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordInput,
  ) {
    this.auth.changePassword(user.id, body);
    return sdo({ ok: true });
  }
}
