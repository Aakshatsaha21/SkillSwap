export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';

  console.error(`[SkillSwap Error] ${req.method} ${req.originalUrl}:`, err.message);

  res.status(statusCode).json({
    error: statusCode >= 500 && isProd ? 'An unexpected server error occurred.' : err.message || 'Server error',
    code: err.code || 'INTERNAL_ERROR',
  });
}

export function createHttpError(statusCode, message, code = 'REQUEST_ERROR') {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}
