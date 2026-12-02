import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { toUserSdo, type UserSdo } from '../users/user.types.js';
import { UsersService } from '../users/users.service.js';
import { verifyPassword } from './password.js';
import type {
  ChangePasswordInput,
  RegisterInput,
  UpdateProfileInput,
} from './auth.schemas.js';
import { TokenService } from './token.service.js';

export interface LoginResult {
  user: UserSdo;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
    private readonly activity: ActivityService,
  ) {}

  login(email: string, password: string): LoginResult {
    const record = this.users.findRecordByEmail(email);
    if (!record || !verifyPassword(password, record.passwordHash)) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    if (!record.active) {
      throw new ForbiddenException('Tu cuenta está desactivada');
    }

    this.users.touchLogin(record.id);
    this.activity.record(
      'auth',
      `Inicio de sesión de ${record.name}`,
      record.email,
    );

    return {
      user: toUserSdo(record),
      token: this.tokens.sign(record.id),
    };
  }

  register(input: RegisterInput): LoginResult {
    const user = this.users.create({
      name: input.name,
      email: input.email,
      password: input.password,
      role: 'user',
    });
    this.users.touchLogin(user.id);
    const updatedUser = this.users.findById(user.id) ?? user;
    this.activity.record('auth', `Registro de ${updatedUser.name}`, updatedUser.email);

    return {
      user: updatedUser,
      token: this.tokens.sign(updatedUser.id),
    };
  }

  updateProfile(userId: string, input: UpdateProfileInput): UserSdo {
    const user = this.users.updateProfile(userId, input);
    this.activity.record('auth', `${user.name} actualizó su perfil`, user.email);
    return user;
  }

  changePassword(userId: string, input: ChangePasswordInput): void {
    this.users.changePassword(userId, input.currentPassword, input.newPassword);
    const user = this.users.findById(userId);
    if (user) {
      this.activity.record(
        'auth',
        `${user.name} cambió su contraseña`,
        user.email,
      );
    }
  }

  logout(actor: string): void {
    this.activity.record('auth', 'Cierre de sesión', actor);
  }
}
