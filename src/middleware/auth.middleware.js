// src/middleware/auth.middleware.js
import jwt from 'jsonwebtoken';
import ApiError from '../utils/apiError.js';
import { JWT_SECRET } from '../config/environment.js';
import logger from '../utils/logger.js';
import userRepository from '../modules/users/user.repository.js';

export const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // 2. Check for token in cookies
    else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      logger.debug('No token found in request');
      return next(ApiError.unauthorized('You are not logged in. Please log in to access this resource.'));
    }

    try {
      // 3. Verify token
      const decoded = jwt.verify(token, JWT_SECRET);
      logger.debug('Token decoded:', { userId: decoded.id, role: decoded.role });

      // 4. Check if user still exists
      const user = await userRepository.findById(decoded.id);
      
      if (!user) {
        logger.debug(`User not found for ID: ${decoded.id}`);
        return next(ApiError.unauthorized('The user belonging to this token no longer exists.'));
      }

      logger.debug(`User found: ${user.email}, Role: ${user.role}`);

      // 5. Check if user is active
      if (!user.isActive) {
        logger.debug(`User account deactivated: ${user.email}`);
        return next(ApiError.unauthorized('Your account has been deactivated. Please contact support.'));
      }

      // 6. Check if password was changed after token was issued
      if (user.changedPasswordAfter && user.changedPasswordAfter(decoded.iat)) {
        logger.debug(`Password changed after token issued for: ${user.email}`);
        return next(ApiError.unauthorized('User recently changed password. Please log in again.'));
      }

      // 7. Grant access - attach user to request
      req.user = user;
      req.userId = user._id;
      req.userRole = user.role;

      logger.debug(`User authenticated: ${user.email} with role: ${user.role}`);
      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        logger.debug('JWT Error:', error.message);
        return next(ApiError.unauthorized('Invalid token. Please log in again.'));
      }
      if (error.name === 'TokenExpiredError') {
        logger.debug('Token expired');
        return next(ApiError.unauthorized('Your token has expired. Please log in again.'));
      }
      throw error;
    }
  } catch (error) {
    logger.error('Auth middleware error:', error);
    return next(ApiError.internal('Authentication failed. Please try again later.'));
  }
};

// Role-based access control - FIXED with better error messages
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      logger.debug('Authorize failed: No user in request');
      return next(ApiError.unauthorized('You are not logged in.'));
    }

    logger.debug(`Checking authorization: User role=${req.user.role}, Required roles=${roles}`);

    if (!roles.includes(req.user.role)) {
      logger.debug(`Authorization failed: User role ${req.user.role} not in ${roles}`);
      return next(ApiError.forbidden(
        `This endpoint requires ${roles.join(' or ')} privileges. Your role is ${req.user.role}.`
      ));
    }

    logger.debug(`Authorization successful for role: ${req.user.role}`);
    next();
  };
};

// Optional authentication (doesn't block if no token)
export const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await userRepository.findById(decoded.id);
      
      if (user && user.isActive && !user.changedPasswordAfter(decoded.iat)) {
        req.user = user;
        req.userId = user._id;
        req.userRole = user.role;
      }
    }
    
    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
};

// Specific role check middleware (for cases where you need to check role without protecting)
export const hasRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return next(ApiError.forbidden(`This endpoint requires ${role} privileges.`));
    }
    next();
  };
};

// Check if user owns the resource or is admin
export const isOwnerOrAdmin = (getResourceUserId) => {
  return async (req, res, next) => {
    try {
      if (req.user.role === 'mentor') {
        return next(); // Admin bypass
      }

      const resourceUserId = await getResourceUserId(req);
      
      if (resourceUserId.toString() !== req.userId.toString()) {
        return next(ApiError.forbidden('You do not have permission to access this resource.'));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};