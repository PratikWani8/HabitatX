import mongoose from 'mongoose';
import { AppError } from '../utils/apiResponse.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively strips MongoDB query operators ($-prefixed keys), dot-notation keys,
 * and prototype-pollution properties from incoming objects and arrays.
 */
function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
}

export function sanitizeInputs(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

export function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next, val) => {
    const candidate = val ?? req.params?.[paramName];
    if (!mongoose.isValidObjectId(candidate)) {
      return next(new AppError(`Invalid identifier for ${paramName}`, 400));
    }
    return next();
  };
}
