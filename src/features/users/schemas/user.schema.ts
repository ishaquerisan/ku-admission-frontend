import { z } from 'zod';

export const createUserSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address.')
      .or(z.literal(''))
      .optional(),
    mobile: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid mobile number.')
      .or(z.literal(''))
      .optional(),
    password: z
      .string()
      .min(10, 'Initial password must be at least 10 characters long.'),
    roleCodes: z
      .array(z.string())
      .min(1, 'Select at least one role for this user.'),
  })
  .refine((data) => Boolean(data.email || data.mobile), {
    message: 'Provide at least an email address or a mobile number.',
    path: ['email'],
  });

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address.')
      .or(z.literal(''))
      .optional(),
    mobile: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid mobile number.')
      .or(z.literal(''))
      .optional(),
  })
  .refine((data) => Boolean(data.email || data.mobile), {
    message: 'Provide at least an email address or a mobile number.',
    path: ['email'],
  });

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;
