import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Introduce un correo válido').max(160),
  password: z.string().min(1, 'Introduce tu contraseña').max(72),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  email: z.email('Introduce un correo válido').max(160),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  email: z.email('Introduce un correo válido').max(160),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Introduce tu contraseña actual'),
    newPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
      .max(72),
    confirmPassword: z.string().min(1, 'Confirma la nueva contraseña'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
