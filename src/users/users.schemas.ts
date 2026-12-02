import { z } from 'zod';

export const userRoleSchema = z.enum(['admin', 'user']);
export const userIdParamSchema = z.string().min(1);

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  role: userRoleSchema.optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(160),
  role: userRoleSchema.optional().default('user'),
  password: z.string().min(8).max(72),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.email().max(160).optional(),
  role: userRoleSchema.optional(),
  active: z.boolean().optional(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
