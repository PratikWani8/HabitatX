import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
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
    },
    layoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HabitatLayout',
      required: true,
    },
    reportType: {
      type: String,
      enum: ['full', 'validation', 'resources', 'evacuation'],
      default: 'full',
    },
    reportMetadata: {
      title: { type: String, required: true },
      generatedBy: { type: String, default: '' },
      overallScore: { type: Number, default: 0 },
      snapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ userId: 1, createdAt: -1 });
reportSchema.index({ layoutId: 1 });

export const Report = mongoose.model('Report', reportSchema);
