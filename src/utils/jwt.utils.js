// src/utils/jwt.utils.js
import jwt from 'jsonwebtoken';
import { JWT_SECRET, JWT_EXPIRE } from '../config/environment.js';
import ApiError from './apiError.js';

class JWTUtils {
  /**
   * Generate access token
   */
  generateAccessToken(user) {
    const payload = {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.profile.name
    };

    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRE
    });
  }

  /**
   * Generate refresh token (longer lived)
   */
  generateRefreshToken(user) {
    const payload = {
      id: user._id,
      tokenVersion: user.tokenVersion || 1
    };

    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: '30d' // Refresh token expires in 30 days
    });
  }

  /**
   * Verify token
   */
  verifyToken(token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('Token expired');
      }
      if (error.name === 'JsonWebTokenError') {
        throw ApiError.unauthorized('Invalid token');
      }
      throw error;
    }
  }

  /**
   * Verify refresh token and generate new access token
   */
  refreshAccessToken(refreshToken) {
    try {
      const decoded = this.verifyToken(refreshToken);
      
      // Generate new access token
      const newAccessToken = this.generateAccessToken({ 
        _id: decoded.id,
        tokenVersion: decoded.tokenVersion 
      });

      return newAccessToken;
    } catch (error) {
      throw ApiError.unauthorized('Invalid refresh token');
    }
  }

  /**
   * Extract token from authorization header
   */
  extractTokenFromHeader(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    return authHeader.split(' ')[1];
  }

  /**
   * Set token cookie (for web clients)
   */
  setTokenCookie(res, token) {
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
  }

  /**
   * Clear token cookie
   */
  clearTokenCookie(res) {
    res.clearCookie('token');
  }
}

export default new JWTUtils();