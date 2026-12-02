import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { paginate, sdo, sdoCollection } from '../common/sdo.js';
import type { UserSdo } from './user.types.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamSchema,
  type CreateUserInput,
  type ListUsersQuery,
  type UpdateUserInput,
} from './users.schemas.js';
import { UsersService } from './users.service.js';

@Controller('users')
@Roles('admin')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  list(@Query({ schema: listUsersQuerySchema }) query: ListUsersQuery) {
    const { items } = this.users.list(query);
    const page = paginate(items, query.page, query.pageSize);
    return sdoCollection(page.items, page.total, query.page, query.pageSize);
  }

  @Post()
  create(
    @Body({ schema: createUserSchema }) body: CreateUserInput,
    @CurrentUser() actor: UserSdo,
  ) {
    const user = this.users.create(body);
    this.activity.record('user', `Creó al usuario ${user.name}`, actor.email);
    return sdo(user);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: userIdParamSchema }) id: string,
    @Body({ schema: updateUserSchema }) body: UpdateUserInput,
    @CurrentUser() actor: UserSdo,
  ) {
    const user = this.users.update(id, body);
    this.activity.record('user', `Actualizó al usuario ${user.name}`, actor.email);
    return sdo(user);
  }

  @Delete(':id')
  @HttpCode(200)
  remove(
    @Param('id', { schema: userIdParamSchema }) id: string,
    @CurrentUser() actor: UserSdo,
  ) {
    this.users.remove(id, actor.id);
    this.activity.record('user', `Eliminó al usuario ${id}`, actor.email);
    return sdo({ ok: true });
  }
}
