import { z } from 'zod';

export const calculateResourcesSchema = z.object({
  crewSize: z.number().min(1).max(100).default(4),
  missionDuration: z.number().min(1).max(3650).default(180),
  reservePercent: z.number().min(0).max(200).optional(),
  foodKgPerCrewDay: z.number().min(0.2).max(10).optional(),
  waterLPerCrewDay: z.number().min(0.5).max(30).optional(),
  oxygenKgPerCrewDay: z.number().min(0.2).max(5).optional(),
  medicalKgPerCrewDay: z.number().min(0).max(5).optional(),
  sparePartsKgPerDay: z.number().min(0).max(50).optional(),
  wasteKgPerCrewDay: z.number().min(0).max(10).optional(),
  waterRecyclingEfficiency: z.number().min(0).max(99).optional(),
  oxygenRecyclingEfficiency: z.number().min(0).max(99).optional(),
});

export const evacuationSimSchema = z.object({
  disabledExitIds: z.array(z.string().min(1).max(80)).max(50).optional().default([]),
});

export const environmentSimSchema = z.object({
  failedZoneIds: z.array(z.string().min(1).max(80)).max(50).optional().default([]),
});

export const runValidationSchema = z.object({
  customRules: z
    .object({
      minPersonalAreaPerCrew: z.number().min(1).max(50).optional(),
      requiredStorageCapacity: z.number().min(0).max(500).optional(),
      requiredEmergencyExits: z.number().int().min(1).max(12).optional(),
      exerciseAreaMin: z.number().min(0).max(200).optional(),
      medicalAreaMin: z.number().min(0).max(200).optional(),
      foodStorageMin: z.number().min(0).max(200).optional(),
      minCorridorWidth: z.number().min(0.6).max(5).optional(),
      acousticSeparationMeters: z.number().min(0).max(20).optional(),
      usableVolumeFactor: z.number().min(0.4).max(1).optional(),
    })
    .strict()
    .optional(),
});
