import { z } from 'zod';

const moduleSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(60).optional(),
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().min(1).max(100),
  height: z.number().min(1).max(100),
});

export const createMissionSchema = z.object({
  missionName: z.string().trim().min(2, 'Mission name is required').max(120),
  description: z.string().trim().max(1000).optional(),
  destination: z.enum(['Low Earth Orbit', 'Moon', 'Mars', 'Deep Space', 'Custom']).default('Moon'),
  crewSize: z.number().int().min(1).max(100),
  crewCapacity: z.number().int().min(1).max(120).optional(),
  crewRoles: z.array(z.string().trim().max(60)).optional(),
  missionDuration: z.number().int().min(1).max(3650),
  habitatShape: z
    .enum(['Rectangular', 'Cylindrical', 'Circular', 'Modular', 'Custom'])
    .default('Rectangular'),
  dimensions: z.object({
    length: z.number().min(2).max(200).optional(),
    width: z.number().min(2).max(200).optional(),
    diameter: z.number().min(2).max(200).optional(),
    height: z.number().min(2).max(50).default(3.5),
    modules: z.array(moduleSchema).optional(),
  }),
  engineeringRequirements: z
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
    .optional(),
  resourceAssumptions: z
    .object({
      foodKgPerCrewDay: z.number().min(0.2).max(10).optional(),
      waterLPerCrewDay: z.number().min(0.5).max(30).optional(),
      oxygenKgPerCrewDay: z.number().min(0.2).max(5).optional(),
      medicalKgPerCrewDay: z.number().min(0).max(5).optional(),
      sparePartsKgPerDay: z.number().min(0).max(50).optional(),
      wasteKgPerCrewDay: z.number().min(0).max(10).optional(),
      reservePercent: z.number().min(0).max(200).optional(),
      waterRecyclingEfficiency: z.number().min(0).max(99).optional(),
      oxygenRecyclingEfficiency: z.number().min(0).max(99).optional(),
    })
    .optional(),
  createInitialLayout: z.boolean().optional(),
  initialLayoutName: z.string().trim().max(120).optional(),
  seedStarterZones: z.boolean().optional(),
});

export const updateMissionSchema = createMissionSchema.partial();
