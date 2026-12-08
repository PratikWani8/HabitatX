import mongoose from 'mongoose';

const comparisonSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    comparisonName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    layoutIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'HabitatLayout',
        required: true,
      },
    ],
    notes: {
      type: String,
      default: '',
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

comparisonSchema.index({ userId: 1, createdAt: -1 });

export const Comparison = mongoose.model('Comparison', comparisonSchema);
