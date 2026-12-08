import mongoose from 'mongoose';
import { zoneSchema } from './ZoneSchema.js';

const connectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    fromZoneId: { type: String, required: true },
    toZoneId: { type: String, required: true },
    type: {
      type: String,
      enum: ['functional', 'corridor', 'evacuation', 'utility'],
      default: 'functional',
    },
    label: { type: String, default: '' },
  },
  { _id: false }
);

const versionSnapshotSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    savedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
    zones: { type: [zoneSchema], default: [] },
    connections: { type: [connectionSchema], default: [] },
    score: { type: Number, default: 0 },
  },
  { _id: false }
);

const habitatLayoutSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    missionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mission',
      required: true,
      index: true,
    },
    layoutName: {
      type: String,
      required: [true, 'Layout name is required'],
      trim: true,
      maxlength: 120,
    },
    zones: { type: [zoneSchema], default: [] },
    corridors: { type: [zoneSchema], default: [] },
    exits: { type: [zoneSchema], default: [] },
    connections: { type: [connectionSchema], default: [] },
    layoutSettings: {
      scalePxPerMeter: { type: Number, default: 50, min: 15, max: 150 },
      gridSizeMeters: { type: Number, default: 0.5, min: 0.25, max: 5 },
      snapToGrid: { type: Boolean, default: true },
      showGrid: { type: Boolean, default: true },
      showConnections: { type: Boolean, default: true },
      showMeasurements: { type: Boolean, default: true },
    },
    totalArea: { type: Number, default: 0 },
    occupiedArea: { type: Number, default: 0 },
    unusedArea: { type: Number, default: 0 },
    totalVolume: { type: Number, default: 0 },
    score: {
      overall: { type: Number, default: 0 },
      spaceEfficiency: { type: Number, default: 0 },
      safety: { type: Number, default: 0 },
      zoneSeparation: { type: Number, default: 0 },
      accessibility: { type: Number, default: 0 },
      crewComfort: { type: Number, default: 0 },
      missionRequirements: { type: Number, default: 0 },
    },
    validationSummary: {
      criticalCount: { type: Number, default: 0 },
      warningCount: { type: Number, default: 0 },
      infoCount: { type: Number, default: 0 },
      passedCount: { type: Number, default: 0 },
      lastValidatedAt: { type: Date, default: null },
    },
    version: { type: Number, default: 1 },
    versionHistory: { type: [versionSnapshotSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

habitatLayoutSchema.index({ userId: 1, updatedAt: -1 });
habitatLayoutSchema.index({ userId: 1, missionId: 1 });

export const HabitatLayout = mongoose.model('HabitatLayout', habitatLayoutSchema);
