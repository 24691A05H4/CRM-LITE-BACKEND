import { errorResponse } from '../utils/apiResponse.js';

/**
 * Global Express Error Handling Middleware.
 * Standardizes API error output payloads.
 */
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error console logs in development mode
  if (process.env.NODE_ENV === 'development') {
    console.error(err);
  }

  // Mongoose CastError (e.g. invalid ObjectId)
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    return errorResponse(res, message, 404);
  }

  // Mongoose ValidationError
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message).join(', ');
    const detailedErrors = Object.values(err.errors).map((val) => ({
      field: val.path,
      message: val.message,
    }));
    return errorResponse(res, message, 400, detailedErrors);
  }

  // MongoDB Duplicate Key Error (Code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    return errorResponse(res, message, 409, [{ field, message }]);
  }

  // JWT Errors
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, 'Token is invalid', 401);
  }
  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, 'Token has expired, please login again', 401);
  }

  // Default Fallback Server Error
  const payloadMessage = error.message || 'Server error';
  const finalErrorStack = process.env.NODE_ENV === 'development' ? err.stack : null;

  return res.status(error.statusCode || 500).json({
    success: false,
    message: payloadMessage,
    errors: finalErrorStack,
  });
};
