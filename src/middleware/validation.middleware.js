// src/middleware/validation.middleware.js
import ApiError from '../utils/apiError.js';

/**
 * Middleware to validate request data using Joi schema
 * @param {Object} schema - Joi validation schema
 * @param {String} property - Request property to validate (body, query, params)
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    if (!schema) {
      return next();
    }

    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: true
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      return next(ApiError.badRequest(errorMessage));
    }

    // Replace request property with validated value
    req[property] = value;
    next();
  };
};

export default validate;