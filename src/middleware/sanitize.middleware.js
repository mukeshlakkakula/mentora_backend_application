// src/middleware/sanitize.middleware.js
import logger from '../utils/logger.js';

/**
 * Custom middleware to sanitize inputs against:
 * - NoSQL injection (removes $ and . operators)
 * - XSS attacks (escapes HTML characters)
 * 
 * This avoids modifying read-only properties by creating new objects
 */
const sanitizeMiddleware = (req, res, next) => {
  try {
    // Store original values for logging if needed
    const originalQuery = { ...req.query };
    const originalBody = req.body ? { ...req.body } : {};
    const originalParams = { ...req.params };

    // Sanitize all inputs
    const sanitizedQuery = sanitizeObject(originalQuery);
    const sanitizedBody = sanitizeObject(originalBody);
    const sanitizedParams = sanitizeObject(originalParams);

    // Attach sanitized versions to request (using new properties)
    req.sanitized = {
      query: sanitizedQuery,
      body: sanitizedBody,
      params: sanitizedParams
    };

    // Also attach to body/query/params for convenience (if needed)
    // But we'll use a getter to avoid direct modification issues
    Object.defineProperty(req, 'safeBody', {
      get: () => sanitizedBody
    });

    Object.defineProperty(req, 'safeQuery', {
      get: () => sanitizedQuery
    });

    Object.defineProperty(req, 'safeParams', {
      get: () => sanitizedParams
    });

    // Log if any sanitization happened (for debugging)
    if (hasSanitizationOccurred(originalQuery, sanitizedQuery) ||
        hasSanitizationOccurred(originalBody, sanitizedBody) ||
        hasSanitizationOccurred(originalParams, sanitizedParams)) {
      logger.warn('Input sanitization applied', {
        path: req.path,
        method: req.method,
        ip: req.ip
      });
    }

    next();
  } catch (error) {
    logger.error('Sanitization middleware error:', error);
    next(error);
  }
};

/**
 * Recursively sanitize an object
 * Removes MongoDB operators ($) and dots (.) from keys
 * Escapes HTML in string values
 */
const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') {
    return sanitizePrimitive(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }

  const sanitized = {};
  
  Object.keys(obj).forEach(key => {
    // Sanitize the key (remove $ and .)
    const sanitizedKey = key.replace(/[$\\.]/g, '_');
    
    // Sanitize the value
    const value = obj[key];
    
    if (value && typeof value === 'object') {
      sanitized[sanitizedKey] = sanitizeObject(value);
    } else {
      sanitized[sanitizedKey] = sanitizePrimitive(value);
    }

    // Log if key was modified
    if (sanitizedKey !== key) {
      logger.debug(`Sanitized key: ${key} -> ${sanitizedKey}`);
    }
  });

  return sanitized;
};

/**
 * Sanitize primitive values
 * - Strings: Escape HTML to prevent XSS
 * - Others: Return as is
 */
const sanitizePrimitive = (value) => {
  if (typeof value === 'string') {
    // Escape HTML characters to prevent XSS
    return escapeHtml(value);
  }
  return value;
};

/**
 * Escape HTML special characters
 */
const escapeHtml = (text) => {
  if (!text) return text;
  
  const htmlEscapes = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;'
  };
  
  return text.replace(/[&<>"'`]/g, char => htmlEscapes[char]);
};

/**
 * Check if sanitization actually modified the object
 */
const hasSanitizationOccurred = (original, sanitized) => {
  return JSON.stringify(original) !== JSON.stringify(sanitized);
};

/**
 * Middleware to use sanitized values in controllers
 * This helps transition from req.body to req.safeBody
 */
export const useSanitized = (req, res, next) => {
  // Replace req.body, req.query, req.params with sanitized versions
  // Only do this if you're sure your controllers expect sanitized data
  if (req.sanitized) {
    // Create new objects instead of assigning directly
    req.body = { ...req.sanitized.body };
    
    // For query and params, we need to be careful
    // Let's create a new object that will be used
    req.query = { ...req.sanitized.query };
    req.params = { ...req.sanitized.params };
  }
  next();
};

export default sanitizeMiddleware;