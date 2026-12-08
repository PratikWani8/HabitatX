import { z } from 'zod';
import { ZONE_TYPES } from '../models/ZoneSchema.js';

export const zoneInputSchema = z.object({
  zoneId: z.string().min(1),
  type: z.enum(ZONE_TYPES),
  name: z.string().trim().min(1).max(80),
  x: z.number(),
  y: z.number(),
  width: z.number().min(0.4).max(200),
  height: z.number().min(0.4).max(200),
  rotation: z.number().min(-360).max(360).default(0),
  floor: z.number().int().min(1).max(10).default(1),
  area: z.number().min(0).optional(),
  volume: z.number().min(0).optional(),
  capacity: z.number().int().min(0).max(100).default(2),
  noiseLevel: z.number().min(0).max(120).default(35),
  priority: z.enum(['critical', 'high', 'medium', 'low']).default('medium'),
  color: z.string().max(30).default('#00D9FF'),
  customProperties: z
    .object({
      notes: z.string().max(500).optional(),
      equipment: z.array(z.string()).optional(),
      acousticIsolation: z.number().min(0).max(40).optional(),
      isOccupied: z.boolean().optional(),
      doorPosition: z.string().optional(),
    })
    .optional(),
});

const connectionInputSchema = z.object({
  id: z.string().min(1),
  fromZoneId: z.string().min(1),
  toZoneId: z.string().min(1),
  type: z.enum(['functional', 'corridor', 'evacuation', 'utility']).default('functional'),
  label: z.string().max(80).optional(),
});

export const createLayoutSchema = z.object({
  missionId: z.string().min(1, 'Mission ID is required'),
  layoutName: z.string().trim().min(2).max(120),
  zones: z.array(zoneInputSchema).default([]),
  connections: z.array(connectionInputSchema).default([]),
  layoutSettings: z
    .object({
      scalePxPerMeter: z.number().min(15).max(150).optional(),
      gridSizeMeters: z.number().min(0.25).max(5).optional(),
      snapToGrid: z.boolean().optional(),
      showGrid: z.boolean().optional(),
      showConnections: z.boolean().optional(),
      showMeasurements: z.boolean().optional(),
    })
    .optional(),
});

export const updateLayoutSchema = z.object({
  layoutName: z.string().trim().min(2).max(120).optional(),
  zones: z.array(zoneInputSchema).optional(),
  connections: z.array(connectionInputSchema).optional(),
  layoutSettings: z
    .object({
      scalePxPerMeter: z.number().min(15).max(150).optional(),
      gridSizeMeters: z.number().min(0.25).max(5).optional(),
      snapToGrid: z.boolean().optional(),
      showGrid: z.boolean().optional(),
      showConnections: z.boolean().optional(),
      showMeasurements: z.boolean().optional(),
    })
    .optional(),
});

export const createVersionSchema = z.object({
  note: z.string().trim().max(200).optional(),
});

export const applyOptimizationSchema = z.object({
  proposedZones: z.array(zoneInputSchema).optional(),
});
