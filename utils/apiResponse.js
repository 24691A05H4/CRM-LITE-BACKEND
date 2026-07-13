/**
 * Success API Response Helper.
 * @param {Object} res - Express response object
 * @param {any} data - Data to send back
 * @param {string} [message='Operation successful'] - Informative success message
 * @param {number} [statusCode=200] - HTTP Status Code
 */
export const successResponse = (res, data, message = 'Operation successful', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Error API Response Helper.
 * @param {Object} res - Express response object
 * @param {string} message - Informative error message description
 * @param {number} [statusCode=500] - HTTP Status Code
 * @param {any} [errors=null] - Array or object containing validation/detailed error records
 */
export const errorResponse = (res, message, statusCode = 500, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

/**
 * Paginated API Response Helper.
 * @param {Object} res - Express response object
 * @param {any[]} data - The data array slice
 * @param {number} total - Total records in database matching query
 * @param {number} page - Current page index
 * @param {number} limit - Target records count per page
 */
export const paginatedResponse = (res, data, total, page, limit) => {
  const pages = Math.ceil(total / limit);
  return res.status(200).json({
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      pages,
      hasNext: page < pages,
      hasPrev: page > 1,
    },
  });
};
