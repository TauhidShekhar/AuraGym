import { z } from 'zod';

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80, 'Name is too long'),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s()-]{8,16}$/, 'Please enter a valid phone number'),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms and Privacy Policy' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(20, 'Reset token is invalid'),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(20, 'Verification token is invalid'),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').optional(),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s()-]{8,16}$/, 'Please enter a valid phone number')
      .optional(),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address').optional(),
    profileImage: z
      .string()
      .trim()
      .refine((v) => !v || /^https?:\/\/.+/.test(v), 'Profile image must be a valid URL')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one profile field to update',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: strongPasswordSchema,
    confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  });
