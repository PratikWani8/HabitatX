import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';

export async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      return next(new AppError('Invalid or expired authentication token.', 401));
    }

    const user = await User.findById(decoded.id).lean();
    if (!user) {
      return next(new AppError('User account no longer exists.', 401));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function signToken(userId) {
  return jwt.sign({ id: userId }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  });
}
