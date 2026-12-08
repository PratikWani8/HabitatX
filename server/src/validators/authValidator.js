import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  organization: z.string().trim().max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const SAFE_IMAGE_URL_RE = /^(?:https?:\/\/|\/)[^\s"'<>]+$/i;

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  organization: z.string().trim().max(100).optional(),
  profileImage: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || SAFE_IMAGE_URL_RE.test(v), 'Profile image must be a valid HTTP(S) or relative path')
    .optional(),
  preferences: z
    .object({
      defaultScalePxPerMeter: z.number().min(20).max(120).optional(),
      aiLanguage: z.enum(['en', 'hi', 'mr']).optional(),
      autosaveEnabled: z.boolean().optional(),
    })
    .optional(),
});
