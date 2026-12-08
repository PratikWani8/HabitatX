import mongoose from 'mongoose';

export const ZONE_TYPES = [
  'sleeping',
  'exercise',
  'hygiene',
  'food',
  'work',
  'medical',
  'storage',
  'emergency_exit',
  'corridor',
  'airlock',
  'utility',
  'life_support',
];

export const zoneSchema = new mongoose.Schema(
  {
    zoneId: { type: String, required: true },
    type: { type: String, enum: ZONE_TYPES, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    width: { type: Number, required: true, min: 0.4 },
    height: { type: Number, required: true, min: 0.4 },
    rotation: { type: Number, default: 0 },
    floor: { type: Number, default: 1 },
    area: { type: Number, default: 0 },
    volume: { type: Number, default: 0 },
    capacity: { type: Number, default: 2, min: 0 },
    noiseLevel: { type: Number, default: 35, min: 0, max: 120 },
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium',
    },
    color: { type: String, default: '#00D9FF' },
    customProperties: {
      notes: { type: String, default: '' },
      equipment: { type: [String], default: [] },
      acousticIsolation: { type: Number, default: 0, min: 0, max: 40 },
      isOccupied: { type: Boolean, default: true },
      doorPosition: { type: String, default: 'auto' },
    },
  },
  { _id: false }
);
