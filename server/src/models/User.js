import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },
    profileImage: {
      type: String,
      default: '',
    },
    organization: {
      type: String,
      default: 'Independent Mission Architect',
      trim: true,
      maxlength: 100,
    },
    preferences: {
      defaultScalePxPerMeter: { type: Number, default: 50 },
      preferredUnits: { type: String, enum: ['metric'], default: 'metric' },
      aiLanguage: { type: String, enum: ['en', 'hi', 'mr'], default: 'en' },
      autosaveEnabled: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model('User', userSchema);
