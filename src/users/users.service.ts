import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { loadJsonStore, saveJsonStore } from '../common/json-store.js';
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from './users.schemas.js';
import { toUserSdo, type UserRecord, type UserSdo } from './user.types.js';

interface UsersStoreState {
  users: UserRecord[];
  sequence: number;
}

function seedUser(
  id: string,
  name: string,
  email: string,
  role: UserRecord['role'],
  password: string,
  createdAt: string,
  active = true,
): UserRecord {
  return {
    id,
    name,
    email,
    role,
    active,
    createdAt,
    lastLoginAt: null,
    passwordHash: hashPassword(password),
  };
}

function initialUsersState(): UsersStoreState {
  const users: UserRecord[] = [
    seedUser('usr_1', 'Admin Demo', 'admin@demo.com', 'admin', 'Admin123!', '2026-01-10T09:00:00.000Z'),
    seedUser('usr_2', 'Ana Torres', 'ana@demo.com', 'user', 'Usuario123!', '2026-02-18T11:30:00.000Z'),
    seedUser('usr_3', 'Luis Ramírez', 'luis@demo.com', 'user', 'Usuario123!', '2026-04-02T15:10:00.000Z'),
    seedUser('usr_4', 'Marta Gil', 'marta@demo.com', 'user', 'Usuario123!', '2026-06-21T08:45:00.000Z', false),
  ];
  return { users, sequence: users.length };
}

/**
 * User store backed by a JSON file on disk (and purely in-memory during tests).
 * Seeded on boot so the app works with zero setup; swap for a database repository
 * without changing the controller contract.
 */
@Injectable()
export class UsersService {
  private readonly state = loadJsonStore<UsersStoreState>(
    'users.json',
    initialUsersState,
  );

  private get users(): UserRecord[] {
    return this.state.users;
  }

  private persist(): void {
    saveJsonStore('users.json', this.state);
  }

  list(query: ListUsersQuery): { items: UserSdo[]; total: number } {
    const search = query.search.toLowerCase();
    const filtered = this.users
      .filter((user) => {
        if (query.role && user.role !== query.role) return false;
        if (!search) return true;
        return (
          user.name.toLowerCase().includes(search) ||
          user.email.toLowerCase().includes(search)
        );
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { items: filtered.map(toUserSdo), total: filtered.length };
  }

  findById(id: string): UserSdo | undefined {
    const user = this.users.find((candidate) => candidate.id === id);
    return user ? toUserSdo(user) : undefined;
  }

  findRecordById(id: string): UserRecord | undefined {
    return this.users.find((candidate) => candidate.id === id);
  }

  findRecordByEmail(email: string): UserRecord | undefined {
    const normalized = email.trim().toLowerCase();
    return this.users.find((candidate) => candidate.email === normalized);
  }

  create(input: CreateUserInput): UserSdo {
    this.assertEmailAvailable(input.email);
    const user: UserRecord = {
      id: `usr_${++this.state.sequence}`,
      name: input.name,
      email: input.email.toLowerCase(),
      role: input.role,
      active: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
      passwordHash: hashPassword(input.password),
    };
    this.users.push(user);
    this.persist();
    return toUserSdo(user);
  }

  update(id: string, input: UpdateUserInput): UserSdo {
    const user = this.getRecordOrFail(id);
    if (input.email && input.email.toLowerCase() !== user.email) {
      this.assertEmailAvailable(input.email, id);
    }
    const nextRole = input.role ?? user.role;
    const nextActive = input.active ?? user.active;
    this.assertAdminRemains(user, nextRole, nextActive);

    if (input.name !== undefined) user.name = input.name;
    if (input.email !== undefined) user.email = input.email.toLowerCase();
    user.role = nextRole;
    user.active = nextActive;
    this.persist();
    return toUserSdo(user);
  }

  updateProfile(id: string, input: { name: string; email: string }): UserSdo {
    const user = this.getRecordOrFail(id);
    if (input.email.toLowerCase() !== user.email) {
      this.assertEmailAvailable(input.email, id);
    }
    user.name = input.name;
    user.email = input.email.toLowerCase();
    this.persist();
    return toUserSdo(user);
  }

  changePassword(id: string, currentPassword: string, newPassword: string): void {
    const user = this.getRecordOrFail(id);
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }
    user.passwordHash = hashPassword(newPassword);
    this.persist();
  }

  remove(id: string, currentUserId: string): void {
    const user = this.getRecordOrFail(id);
    if (user.id === currentUserId) {
      throw new BadRequestException('No puedes eliminar tu propia cuenta');
    }
    this.assertAdminRemains(user, 'user', false);
    const index = this.users.findIndex((candidate) => candidate.id === id);
    this.users.splice(index, 1);
    this.persist();
  }

  touchLogin(id: string): void {
    const user = this.findRecordById(id);
    if (user) {
      user.lastLoginAt = new Date().toISOString();
      this.persist();
    }
  }

  private getRecordOrFail(id: string): UserRecord {
    const user = this.findRecordById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  private assertEmailAvailable(email: string, exceptId?: string): void {
    const normalized = email.trim().toLowerCase();
    const exists = this.users.some(
      (user) => user.email === normalized && user.id !== exceptId,
    );
    if (exists) throw new ConflictException('Ya existe un usuario con ese correo');
  }

  private assertAdminRemains(
    user: UserRecord,
    nextRole: UserRecord['role'],
    nextActive: boolean,
  ): void {
    const wasActiveAdmin = user.role === 'admin' && user.active;
    const staysActiveAdmin = nextRole === 'admin' && nextActive;
    if (!wasActiveAdmin || staysActiveAdmin) return;
    const otherAdmins = this.users.filter(
      (candidate) =>
        candidate.id !== user.id && candidate.role === 'admin' && candidate.active,
    );
    if (otherAdmins.length === 0) {
      throw new BadRequestException(
        'Debe existir al menos un administrador activo',
      );
    }
  }
}
