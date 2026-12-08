import mongoose from 'mongoose';

const moduleRectSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, default: 'Module' },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const missionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    missionName: {
      type: String,
      required: [true, 'Mission name is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    destination: {
      type: String,
      enum: ['Low Earth Orbit', 'Moon', 'Mars', 'Deep Space', 'Custom'],
      default: 'Moon',
    },
    crewSize: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 4,
    },
    crewCapacity: {
      type: Number,
      min: 1,
      max: 120,
      default: 6,
    },
    crewRoles: {
      type: [String],
      default: ['Commander', 'Flight Engineer', 'Medical Officer', 'Science Specialist'],
    },
    missionDuration: {
      type: Number,
      required: true,
      min: 1,
      max: 3650,
      default: 180,
    },
    habitatShape: {
      type: String,
      enum: ['Rectangular', 'Cylindrical', 'Circular', 'Modular', 'Custom'],
      default: 'Rectangular',
    },
    dimensions: {
      length: { type: Number, min: 2, max: 200, default: 16 },
      width: { type: Number, min: 2, max: 200, default: 10 },
      diameter: { type: Number, min: 2, max: 200, default: 12 },
      height: { type: Number, min: 2, max: 50, default: 3.5 },
      modules: { type: [moduleRectSchema], default: [] },
    },
    calculatedMetrics: {
      floorArea: { type: Number, default: 160 },
      internalVolume: { type: Number, default: 560 },
      usableVolume: { type: Number, default: 476 },
      availableVolume: { type: Number, default: 476 },
    },
    engineeringRequirements: {
      minPersonalAreaPerCrew: { type: Number, default: 4.5 },
      requiredStorageCapacity: { type: Number, default: 12 },
      requiredEmergencyExits: { type: Number, default: 2 },
      exerciseAreaMin: { type: Number, default: 8 },
      medicalAreaMin: { type: Number, default: 6 },
      foodStorageMin: { type: Number, default: 6 },
      minCorridorWidth: { type: Number, default: 1.2 },
      acousticSeparationMeters: { type: Number, default: 2.0 },
      usableVolumeFactor: { type: Number, default: 0.85 },
    },
    resourceAssumptions: {
      foodKgPerCrewDay: { type: Number, default: 1.8 },
      waterLPerCrewDay: { type: Number, default: 4.5 },
      oxygenKgPerCrewDay: { type: Number, default: 0.84 },
      medicalKgPerCrewDay: { type: Number, default: 0.15 },
      sparePartsKgPerDay: { type: Number, default: 1.2 },
      wasteKgPerCrewDay: { type: Number, default: 1.4 },
      reservePercent: { type: Number, default: 20 },
      waterRecyclingEfficiency: { type: Number, default: 85 },
      oxygenRecyclingEfficiency: { type: Number, default: 75 },
    },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'Archived'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

missionSchema.index({ userId: 1, createdAt: -1 });
missionSchema.index({ userId: 1, updatedAt: -1 });

export const Mission = mongoose.model('Mission', missionSchema);
