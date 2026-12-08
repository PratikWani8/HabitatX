import { ZodError } from 'zod';
import { sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const details = err.errors.map((e) => ({
      path: e.path.join('.'),
      message: e.message,
    }));
    return sendError(res, 'Validation failed', 400, details);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, `A record with that ${field} already exists.`, 409);
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    return sendError(res, 'Database validation failed', 400, details);
  }

  if (err.name === 'CastError') {
    return sendError(res, `Invalid identifier for ${err.path}`, 400);
  }

  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Internal server error';
  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[HabitatX Error]', err);
  }
  return sendError(res, message, statusCode, err.details);
}
