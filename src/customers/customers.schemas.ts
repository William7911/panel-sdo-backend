import { z } from 'zod';

export const customerPlanSchema = z.enum(['free', 'pro', 'enterprise']);
export const customerStatusSchema = z.enum(['active', 'pending', 'inactive']);
export const idParamSchema = z.string().min(1);

export const listCustomersQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  status: customerStatusSchema.optional(),
  plan: customerPlanSchema.optional(),
  sort: z.enum(['createdAt', 'name', 'mrr']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(8),
});

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  email: z.email('Introduce un correo válido').max(160),
  company: z.string().trim().min(2, 'La empresa es obligatoria').max(80),
  plan: customerPlanSchema.optional().default('pro'),
  status: customerStatusSchema.optional().default('pending'),
  mrr: z.coerce
    .number()
    .min(0, 'El MRR no puede ser negativo')
    .max(1_000_000)
    .optional()
    .default(0),
});

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.email().max(160).optional(),
  company: z.string().trim().min(2).max(80).optional(),
  plan: customerPlanSchema.optional(),
  status: customerStatusSchema.optional(),
  mrr: z.coerce.number().min(0).max(1_000_000).optional(),
});

export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
