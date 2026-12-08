export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

export function sendSuccess(res, data = null, message = 'OK', statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendError(res, message = 'Internal Server Error', statusCode = 500, details = undefined) {
  const payload = {
    success: false,
    message,
  };
  if (details !== undefined) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
}
