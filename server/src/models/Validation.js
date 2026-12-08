import mongoose from 'mongoose';

const issueSchema = new mongoose.Schema(
  {
    issueId: { type: String, required: true },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'info', 'passed'],
      required: true,
    },
    category: { type: String, required: true },
    description: { type: String, required: true },
    affectedZones: { type: [String], default: [] },
    location: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      overlapArea: { type: Number, default: 0 },
    },
    suggestedCorrection: { type: String, default: '' },
    ruleReference: { type: String, default: '' },
  },
  { _id: false }
);

const validationSchema = new mongoose.Schema(
  {
    layoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HabitatLayout',
      required: true,
      index: true,
    },
    missionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mission',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    categoryScores: {
      spaceEfficiency: { type: Number, default: 0 },
      safety: { type: Number, default: 0 },
      zoneSeparation: { type: Number, default: 0 },
      accessibility: { type: Number, default: 0 },
      crewComfort: { type: Number, default: 0 },
      missionRequirements: { type: Number, default: 0 },
    },
    metrics: {
      totalArea: { type: Number, default: 0 },
      occupiedArea: { type: Number, default: 0 },
      unusedArea: { type: Number, default: 0 },
      spaceUtilizationPercent: { type: Number, default: 0 },
      areaPerCrew: { type: Number, default: 0 },
      volumePerCrew: { type: Number, default: 0 },
      zoneCount: { type: Number, default: 0 },
    },
    issues: { type: [issueSchema], default: [] },
    passedChecks: { type: [issueSchema], default: [] },
    evacuationAnalysis: {
      totalExits: { type: Number, default: 0 },
      accessibleExits: { type: Number, default: 0 },
      blockedExits: { type: Number, default: 0 },
      unreachableZones: { type: [String], default: [] },
      routes: { type: mongoose.Schema.Types.Mixed, default: [] },
      bottlenecks: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

validationSchema.index({ layoutId: 1, createdAt: -1 });
validationSchema.index({ userId: 1, createdAt: -1 });

export const Validation = mongoose.model('Validation', validationSchema);
