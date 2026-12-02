import { Injectable } from '@nestjs/common';
import { ActivityService, type ActivityEntry } from '../activity/activity.service.js';
import { CustomersService } from '../customers/customers.service.js';
import {
  toCustomerSdo,
  type CustomerPlan,
  type CustomerSdo,
  type CustomerStatus,
} from '../customers/customer.types.js';

const MONTH_LABELS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const PLANS: CustomerPlan[] = ['free', 'pro', 'enterprise'];
const STATUSES: CustomerStatus[] = ['active', 'pending', 'inactive'];

export interface DashboardSummary {
  kpis: {
    totalCustomers: number;
    activeCustomers: number;
    mrr: number;
    newThisMonth: number;
    newPreviousMonth: number;
    mrrGrowth: number;
    activeRate: number;
  };
  revenueSeries: { month: string; label: string; value: number }[];
  planDistribution: { plan: CustomerPlan; count: number; mrr: number }[];
  statusDistribution: { status: CustomerStatus; count: number }[];
  latestCustomers: CustomerSdo[];
  topCustomers: CustomerSdo[];
  activity: ActivityEntry[];
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly customers: CustomersService,
    private readonly activity: ActivityService,
  ) {}

  summary(): DashboardSummary {
    const all = this.customers.findAll();
    const active = all.filter((customer) => customer.status === 'active');
    const mrr = active.reduce((total, customer) => total + customer.mrr, 0);

    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const previousMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
    );

    const newThisMonth = all.filter(
      (customer) => new Date(customer.createdAt) >= monthStart,
    ).length;
    const newPreviousMonth = all.filter((customer) => {
      const createdAt = new Date(customer.createdAt);
      return createdAt >= previousMonthStart && createdAt < monthStart;
    }).length;

    const revenueSeries = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - index), 1),
      );
      const monthEnd = new Date(
        Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() + 1, 1),
      );
      const value = active
        .filter((customer) => new Date(customer.createdAt) < monthEnd)
        .reduce((total, customer) => total + customer.mrr, 0);
      return {
        month: `${monthDate.getUTCFullYear()}-${String(monthDate.getUTCMonth() + 1).padStart(2, '0')}`,
        label: MONTH_LABELS[monthDate.getUTCMonth()],
        value,
      };
    });

    const previousMrr = revenueSeries.at(-2)?.value ?? 0;
    const mrrGrowth =
      previousMrr === 0
        ? 0
        : Math.round(((mrr - previousMrr) / previousMrr) * 1000) / 10;

    return {
      kpis: {
        totalCustomers: all.length,
        activeCustomers: active.length,
        mrr,
        newThisMonth,
        newPreviousMonth,
        mrrGrowth,
        activeRate:
          all.length === 0 ? 0 : Math.round((active.length / all.length) * 100),
      },
      revenueSeries,
      planDistribution: PLANS.map((plan) => ({
        plan,
        count: all.filter((customer) => customer.plan === plan).length,
        mrr: active
          .filter((customer) => customer.plan === plan)
          .reduce((total, customer) => total + customer.mrr, 0),
      })),
      statusDistribution: STATUSES.map((status) => ({
        status,
        count: all.filter((customer) => customer.status === status).length,
      })),
      latestCustomers: [...all]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5)
        .map(toCustomerSdo),
      topCustomers: [...active]
        .sort((a, b) => b.mrr - a.mrr)
        .slice(0, 4)
        .map(toCustomerSdo),
      activity: this.activity.list(8),
    };
  }
}
