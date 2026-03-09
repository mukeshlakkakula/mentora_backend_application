// src/utils/request-helper.js
import logger from "./logger.js";

/**
 * Get sanitized request body
 * Falls back to original body if sanitized version doesn't exist
 */
export const getSanitizedBody = (req) => {
  if (req.sanitized?.body) {
    return req.sanitized.body;
  }

  // Log warning if sanitized body is missing
  if (process.env.NODE_ENV === "development") {
    logger.debug("Sanitized body not found, using original body");
  }

  return req.body || {};
};

/**
 * Get sanitized query parameters
 * Falls back to original query if sanitized version doesn't exist
 */
export const getSanitizedQuery = (req) => {
  if (req.sanitized?.query) {
    return req.sanitized.query;
  }

  return req.query || {};
};

/**
 * Get sanitized URL parameters
 * Falls back to original params if sanitized version doesn't exist
 */
export const getSanitizedParams = (req) => {
  if (req.sanitized?.params) {
    return req.sanitized.params;
  }

  return req.params || {};
};

/**
 * Get all sanitized request data
 */
export const getSanitizedRequest = (req) => {
  return {
    body: getSanitizedBody(req),
    query: getSanitizedQuery(req),
    params: getSanitizedParams(req),
    headers: req.headers,
    ip: req.ip,
    method: req.method,
    path: req.path,
    user: req.user,
    userId: req.userId,
    userRole: req.userRole,
  };
};

/**
 * Check if request has valid sanitized data
 */
export const hasValidSanitizedData = (req) => {
  return !!(
    req.sanitized?.body ||
    req.sanitized?.query ||
    req.sanitized?.params
  );
};

/**
 * Log sanitized request data (for debugging)
 */
export const logSanitizedRequest = (req, message = "Sanitized request") => {
  if (process.env.NODE_ENV === "development") {
    logger.debug(message, {
      body: getSanitizedBody(req),
      query: getSanitizedQuery(req),
      params: getSanitizedParams(req),
    });
  }
};
