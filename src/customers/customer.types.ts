export type CustomerPlan = 'free' | 'pro' | 'enterprise';
export type CustomerStatus = 'active' | 'pending' | 'inactive';

/** Internal record. */
export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: CustomerPlan;
  status: CustomerStatus;
  mrr: number;
  createdAt: string;
  updatedAt: string;
}

/** Service Data Object exposed by the API. */
export type CustomerSdo = CustomerRecord;

export function toCustomerSdo(customer: CustomerRecord): CustomerSdo {
  return { ...customer };
}
