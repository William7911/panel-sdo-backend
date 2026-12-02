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
import { CurrentUser } from '../auth/decorators.js';
import { sdo, sdoCollection } from '../common/sdo.js';
import type { UserSdo } from '../users/user.types.js';
import {
  createCustomerSchema,
  idParamSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
  type CreateCustomerInput,
  type ListCustomersQuery,
  type UpdateCustomerInput,
} from './customers.schemas.js';
import { CustomersService } from './customers.service.js';
import { toCustomerSdo } from './customer.types.js';

@Controller('customers')
export class CustomersController {
  constructor(
    private readonly customers: CustomersService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  list(@Query({ schema: listCustomersQuerySchema }) query: ListCustomersQuery) {
    const { items, total } = this.customers.list(query);
    return sdoCollection(
      items.map(toCustomerSdo),
      total,
      query.page,
      query.pageSize,
    );
  }

  @Get(':id')
  findOne(@Param('id', { schema: idParamSchema }) id: string) {
    return sdo(toCustomerSdo(this.customers.findById(id)));
  }

  @Post()
  create(
    @Body({ schema: createCustomerSchema }) body: CreateCustomerInput,
    @CurrentUser() actor: UserSdo,
  ) {
    const customer = this.customers.create(body);
    this.activity.record(
      'customer',
      `Agregó al cliente ${customer.name} (${customer.company})`,
      actor.email,
    );
    return sdo(toCustomerSdo(customer));
  }

  @Patch(':id')
  update(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateCustomerSchema }) body: UpdateCustomerInput,
    @CurrentUser() actor: UserSdo,
  ) {
    const customer = this.customers.update(id, body);
    this.activity.record(
      'customer',
      `Actualizó al cliente ${customer.name}`,
      actor.email,
    );
    return sdo(toCustomerSdo(customer));
  }

  @Delete(':id')
  @HttpCode(200)
  remove(
    @Param('id', { schema: idParamSchema }) id: string,
    @CurrentUser() actor: UserSdo,
  ) {
    const customer = this.customers.remove(id);
    this.activity.record(
      'customer',
      `Eliminó al cliente ${customer.name}`,
      actor.email,
    );
    return sdo({ ok: true });
  }
}
