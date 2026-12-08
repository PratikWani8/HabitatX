import mongoose from 'mongoose';
import { z } from 'zod';

const DATA_IMAGE_RE = /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/;

export const generateReportSchema = z.object({
  layoutId: z
    .string()
    .min(1)
    .refine((id) => mongoose.isValidObjectId(id), 'Invalid layoutId'),
  reportType: z.enum(['full', 'validation', 'resources', 'evacuation']).default('full'),
  layoutImageBase64: z
    .string()
    .max(1_500_000, 'Layout snapshot image exceeds maximum allowed size')
    .refine((v) => DATA_IMAGE_RE.test(v), 'Layout image must be a valid PNG or JPEG base64 data URI')
    .optional()
    .nullable(),
});
