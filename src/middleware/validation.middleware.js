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

    // Get the data to validate
    const dataToValidate = req[property];

    const { error, value } = schema.validate(dataToValidate, {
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

    // Instead of trying to set a read-only property,
    // we need to handle different property types differently
    if (property === 'body') {
      // Body can be reassigned
      req.body = value;
    } else if (property === 'params') {
      // Params is read-only, so we need to attach validated params elsewhere
      req.validatedParams = value;
    } else if (property === 'query') {
      // Query is read-only, so we attach validated query elsewhere
      req.validatedQuery = value;
    }

    next();
  };
};

export default validate;