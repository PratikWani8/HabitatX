import mongoose from 'mongoose';
import { z } from 'zod';

const objectIdString = z
  .string()
  .min(1)
  .refine((id) => mongoose.isValidObjectId(id), 'Invalid layout identifier');

export const createComparisonSchema = z.object({
  comparisonName: z.string().trim().min(2).max(120),
  layoutIds: z.array(objectIdString).min(2).max(4),
  notes: z.string().trim().max(500).optional(),
});
