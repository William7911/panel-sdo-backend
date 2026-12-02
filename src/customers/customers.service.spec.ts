import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { CustomersService } from './customers.service.js';
import type { ListCustomersQuery } from './customers.schemas.js';

const baseQuery: ListCustomersQuery = {
  search: '',
  sort: 'createdAt',
  order: 'desc',
  page: 1,
  pageSize: 8,
};

describe('CustomersService', () => {
  let service: CustomersService;

  beforeEach(() => {
    service = new CustomersService();
  });

  it('paginates the seeded collection', () => {
    const first = service.list(baseQuery);
    const second = service.list({ ...baseQuery, page: 2 });

    expect(first.total).toBeGreaterThan(8);
    expect(first.items).toHaveLength(8);
    expect(second.items[0].id).not.toBe(first.items[0].id);
  });

  it('filters by search, status and plan', () => {
    const search = service.list({ ...baseQuery, search: 'norte' });
    expect(search.total).toBeGreaterThan(0);
    expect(
      search.items.every((customer) =>
        `${customer.name} ${customer.email} ${customer.company}`
          .toLowerCase()
          .includes('norte'),
      ),
    ).toBe(true);

    const active = service.list({ ...baseQuery, status: 'active' });
    expect(active.items.every((customer) => customer.status === 'active')).toBe(
      true,
    );

    const free = service.list({ ...baseQuery, plan: 'free' });
    expect(free.items.every((customer) => customer.plan === 'free')).toBe(true);
  });

  it('sorts by MRR in both directions', () => {
    const desc = service.list({ ...baseQuery, sort: 'mrr', order: 'desc' });
    const asc = service.list({ ...baseQuery, sort: 'mrr', order: 'asc' });
    expect(desc.items[0].mrr).toBeGreaterThanOrEqual(desc.items.at(-1)!.mrr);
    expect(asc.items[0].mrr).toBeLessThanOrEqual(asc.items.at(-1)!.mrr);
  });

  it('creates, updates and removes a customer', () => {
    const created = service.create({
      name: 'Nuevo Cliente',
      email: 'nuevo@cliente.com',
      company: 'Nueva Co',
      plan: 'pro',
      status: 'active',
      mrr: 300,
    });
    expect(created.id).toMatch(/^cus_/);
    expect(service.findById(created.id).name).toBe('Nuevo Cliente');

    const updated = service.update(created.id, { mrr: 450, status: 'inactive' });
    expect(updated.mrr).toBe(450);
    expect(updated.status).toBe('inactive');

    service.remove(created.id);
    expect(() => service.findById(created.id)).toThrow(NotFoundException);
  });
});
