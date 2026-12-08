import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    profileImage: user.profileImage,
    organization: user.organization,
    preferences: user.preferences,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, organization } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const user = await User.create({
      name,
      email,
      password,
      organization: organization || 'Independent Mission Architect',
    });

    const token = signToken(user._id);
    return sendSuccess(res, { user: sanitizeUser(user), token }, 'Account created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const match = await user.comparePassword(password);
    if (!match) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = signToken(user._id);
    return sendSuccess(res, { user: sanitizeUser(user), token }, 'Authenticated successfully');
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  return sendSuccess(res, { user: sanitizeUser(req.user) }, 'Profile retrieved');
}

export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.organization !== undefined) updates.organization = req.body.organization;
    if (req.body.profileImage !== undefined) updates.profileImage = req.body.profileImage;
    if (req.body.preferences !== undefined) {
      updates.preferences = {
        ...req.user.preferences?.toObject?.(),
        ...req.user.preferences,
        ...req.body.preferences,
      };
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return sendSuccess(res, { user: sanitizeUser(updated) }, 'Profile updated');
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  return sendSuccess(res, null, 'Logged out successfully');
}
