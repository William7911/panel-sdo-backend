import { beforeEach, describe, expect, it } from 'vitest';
import { ActivityService } from '../activity/activity.service.js';
import { CustomersService } from '../customers/customers.service.js';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  let dashboard: DashboardService;
  let customers: CustomersService;

  beforeEach(() => {
    customers = new CustomersService();
    dashboard = new DashboardService(customers, new ActivityService());
  });

  it('aggregates KPIs from the customer store', () => {
    const summary = dashboard.summary();
    const all = customers.findAll();
    const active = all.filter((customer) => customer.status === 'active');

    expect(summary.kpis.totalCustomers).toBe(all.length);
    expect(summary.kpis.activeCustomers).toBe(active.length);
    expect(summary.kpis.mrr).toBe(
      active.reduce((total, customer) => total + customer.mrr, 0),
    );
  });

  it('returns a six-month, non-decreasing revenue series', () => {
    const { revenueSeries } = dashboard.summary();
    expect(revenueSeries).toHaveLength(6);
    for (let index = 1; index < revenueSeries.length; index += 1) {
      expect(revenueSeries[index].value).toBeGreaterThanOrEqual(
        revenueSeries[index - 1].value,
      );
    }
  });

  it('keeps distribution counts consistent', () => {
    const summary = dashboard.summary();
    const planTotal = summary.planDistribution.reduce(
      (total, entry) => total + entry.count,
      0,
    );
    const statusTotal = summary.statusDistribution.reduce(
      (total, entry) => total + entry.count,
      0,
    );
    expect(planTotal).toBe(summary.kpis.totalCustomers);
    expect(statusTotal).toBe(summary.kpis.totalCustomers);
    expect(summary.latestCustomers).toHaveLength(5);
    expect(summary.topCustomers).toHaveLength(4);
  });
});
