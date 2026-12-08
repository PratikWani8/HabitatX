import mongoose from 'mongoose';
import { z } from 'zod';

const objectIdString = z
  .string()
  .min(1)
  .refine((id) => mongoose.isValidObjectId(id), 'Invalid layoutId');

export const assistantChatSchema = z.object({
  layoutId: objectIdString,
  message: z.string().trim().min(1, 'Message is required').max(2000),
  language: z.enum(['en', 'hi', 'mr']).optional(),
});

export const assistantExecuteSchema = z.object({
  layoutId: objectIdString,
  actions: z.array(z.record(z.any())).min(1).max(25),
  confirmed: z
    .boolean()
    .refine((v) => v === true, 'User confirmation is required before applying AI actions.'),
});
