import { Injectable, NotFoundException } from '@nestjs/common';
import { loadJsonStore, saveJsonStore } from '../common/json-store.js';
import { paginate } from '../common/sdo.js';
import type {
  CreateCustomerInput,
  ListCustomersQuery,
  UpdateCustomerInput,
} from './customers.schemas.js';
import {
  toCustomerSdo,
  type CustomerPlan,
  type CustomerRecord,
  type CustomerStatus,
} from './customer.types.js';

type SeedRow = [
  name: string,
  email: string,
  company: string,
  plan: CustomerPlan,
  status: CustomerStatus,
  mrr: number,
  createdAt: string,
];

const SEED: SeedRow[] = [
  ['Lucía Fernández', 'lucia@nortech.es', 'Nortech', 'enterprise', 'active', 2400, '2026-01-12'],
  ['Carlos Mendoza', 'carlos@vialuz.com', 'Vialuz', 'pro', 'active', 399, '2026-01-28'],
  ['Marta Ríos', 'marta@brisa.io', 'Brisa Studio', 'pro', 'active', 299, '2026-02-05'],
  ['Javier Ortega', 'javier@ferrolab.com', 'Ferrolab', 'enterprise', 'active', 1800, '2026-02-19'],
  ['Elena Navarro', 'elena@cobalto.dev', 'Cobalto', 'free', 'pending', 0, '2026-03-02'],
  ['Diego Salas', 'diego@rumbo.app', 'Rumbo', 'pro', 'active', 199, '2026-03-11'],
  ['Paula Vidal', 'paula@lumen.es', 'Lumen Retail', 'enterprise', 'active', 1200, '2026-03-27'],
  ['Sergio Iglesias', 'sergio@taller9.com', 'Taller 9', 'free', 'inactive', 0, '2026-04-04'],
  ['Nuria Campos', 'nuria@aurea.io', 'Áurea', 'pro', 'active', 399, '2026-04-16'],
  ['Andrés Molina', 'andres@zenit.dev', 'Zenit', 'pro', 'pending', 299, '2026-04-29'],
  ['Sofía Herrera', 'sofia@mareo.es', 'Mareo', 'free', 'active', 0, '2026-05-08'],
  ['Pablo Castro', 'pablo@hiedra.com', 'Hiedra', 'enterprise', 'active', 2100, '2026-05-21'],
  ['Irene Vega', 'irene@solsticio.io', 'Solsticio', 'pro', 'active', 299, '2026-06-03'],
  ['Raúl Domínguez', 'raul@cima.app', 'Cima', 'free', 'pending', 0, '2026-06-14'],
  ['Clara Benítez', 'clara@orbita.es', 'Órbita', 'enterprise', 'active', 1800, '2026-06-25'],
  ['Hugo Prieto', 'hugo@nube9.com', 'Nube 9', 'pro', 'inactive', 199, '2026-07-07'],
  ['Alba Serrano', 'alba@trama.io', 'Trama', 'pro', 'active', 399, '2026-07-18'],
  ['Iván Cortés', 'ivan@farol.dev', 'Farol', 'free', 'active', 0, '2026-07-30'],
  ['Rocío Peña', 'rocio@vela.es', 'Vela', 'enterprise', 'active', 2400, '2026-08-11'],
  ['Marcos Luna', 'marcos@petra.com', 'Petra', 'pro', 'pending', 299, '2026-08-23'],
  ['Teresa Blanco', 'teresa@kiosco.io', 'Kiosco', 'free', 'active', 0, '2026-09-04'],
  ['Adrián Rey', 'adrian@motorlab.es', 'Motorlab', 'pro', 'active', 399, '2026-09-15'],
  ['Julia Cano', 'julia@boreal.app', 'Boreal', 'enterprise', 'active', 1200, '2026-09-27'],
  ['Óscar Medina', 'oscar@pluma.io', 'Pluma', 'free', 'inactive', 0, '2026-10-09'],
  ['Marina Soler', 'marina@atlas.es', 'Atlas', 'pro', 'active', 299, '2026-10-21'],
  ['Fernando Gil', 'fernando@cauce.com', 'Cauce', 'enterprise', 'pending', 1800, '2026-11-03'],
  ['Sandra Varela', 'sandra@norte.io', 'Norte', 'pro', 'active', 399, '2026-11-14'],
  ['Bruno Navarro', 'bruno@eco9.es', 'Eco 9', 'free', 'active', 0, '2026-11-20'],
];

function seedCustomers(): CustomerRecord[] {
  return SEED.map(([name, email, company, plan, status, mrr, createdAt], index) => ({
    id: `cus_${index + 1}`,
    name,
    email,
    company,
    plan,
    status,
    mrr,
    createdAt: `${createdAt}T10:00:00.000Z`,
    updatedAt: `${createdAt}T10:00:00.000Z`,
  }));
}

interface CustomersStoreState {
  customers: CustomerRecord[];
  sequence: number;
}

function initialCustomersState(): CustomersStoreState {
  const customers = seedCustomers();
  return { customers, sequence: customers.length };
}

/**
 * Customer store with search, filters, sorting, pagination and JSON persistence
 * on disk (disabled automatically during tests).
 */
@Injectable()
export class CustomersService {
  private readonly state = loadJsonStore<CustomersStoreState>(
    'customers.json',
    initialCustomersState,
  );

  private get customers(): CustomerRecord[] {
    return this.state.customers;
  }

  private persist(): void {
    saveJsonStore('customers.json', this.state);
  }

  list(query: ListCustomersQuery): { items: CustomerRecord[]; total: number } {
    const search = query.search.toLowerCase();
    const filtered = this.customers
      .filter((customer) => {
        if (query.status && customer.status !== query.status) return false;
        if (query.plan && customer.plan !== query.plan) return false;
        if (!search) return true;
        return (
          customer.name.toLowerCase().includes(search) ||
          customer.email.toLowerCase().includes(search) ||
          customer.company.toLowerCase().includes(search)
        );
      })
      .sort((a, b) => {
        const direction = query.order === 'asc' ? 1 : -1;
        if (query.sort === 'name') {
          return a.name.localeCompare(b.name) * direction;
        }
        if (query.sort === 'mrr') {
          return (a.mrr - b.mrr) * direction;
        }
        return a.createdAt.localeCompare(b.createdAt) * direction;
      });

    const page = paginate(filtered, query.page, query.pageSize);
    return {
      items: page.items.map(toCustomerSdo),
      total: page.total,
    };
  }

  findAll(): CustomerRecord[] {
    return this.customers;
  }

  findById(id: string): CustomerRecord {
    const customer = this.customers.find((candidate) => candidate.id === id);
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    return customer;
  }

  create(input: CreateCustomerInput): CustomerRecord {
    const now = new Date().toISOString();
    const customer: CustomerRecord = {
      id: `cus_${++this.state.sequence}`,
      name: input.name,
      email: input.email.toLowerCase(),
      company: input.company,
      plan: input.plan,
      status: input.status,
      mrr: input.mrr,
      createdAt: now,
      updatedAt: now,
    };
    this.customers.unshift(customer);
    this.persist();
    return customer;
  }

  update(id: string, input: UpdateCustomerInput): CustomerRecord {
    const customer = this.findById(id);
    if (input.name !== undefined) customer.name = input.name;
    if (input.email !== undefined) customer.email = input.email.toLowerCase();
    if (input.company !== undefined) customer.company = input.company;
    if (input.plan !== undefined) customer.plan = input.plan;
    if (input.status !== undefined) customer.status = input.status;
    if (input.mrr !== undefined) customer.mrr = input.mrr;
    customer.updatedAt = new Date().toISOString();
    this.persist();
    return customer;
  }

  remove(id: string): CustomerRecord {
    const customer = this.findById(id);
    const index = this.customers.findIndex((candidate) => candidate.id === id);
    this.customers.splice(index, 1);
    this.persist();
    return customer;
  }
}
