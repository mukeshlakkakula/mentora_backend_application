// src/constants/index.js
export const USER_ROLES = {
  PARENT: 'parent',
  MENTOR: 'mentor'
};

export const LESSON_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived'
};

export const SESSION_STATUS = {
  SCHEDULED: 'scheduled',
  ONGOING: 'ongoing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

export const BOOKING_STATUS = {
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  ATTENDED: 'attended'
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503
};

export const LLM = {
  MAX_TEXT_LENGTH: 10000,
  MIN_TEXT_LENGTH: 50,
  DEFAULT_MODEL: 'gpt-3.5-turbo',
  SUMMARY_MAX_WORDS: 120,
  CACHE_TTL: 24 * 60 * 60 * 1000 // 24 hours
};

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100
};

export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/,
  OBJECT_ID: /^[0-9a-fA-F]{24}$/,
  PHONE: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/ // NEW
};

// NEW: Auth related constants
export const AUTH = {
  ACCESS_TOKEN_EXPIRE: '7d',
  REFRESH_TOKEN_EXPIRE: '30d',
  PASSWORD_RESET_EXPIRE: 10 * 60 * 1000, // 10 minutes
  MAX_LOGIN_ATTEMPTS: 5,
  LOCK_TIME: 30 * 60 * 1000, // 30 minutes
  BCRYPT_ROUNDS: 10
};

// NEW: Cookie settings
export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
};