// src/modules/auth/auth.validation.js
import Joi from 'joi';
import { USER_ROLES } from '../../constants/index.js';

// Common validation rules
const emailSchema = Joi.string()
  .email()
  .required()
  .messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  });

const passwordSchema = Joi.string()
  .min(8)
  .required()
  .pattern(/^(?=.*[A-Za-z])(?=.*\d)/)
  .messages({
    'string.min': 'Password must be at least 8 characters long',
    'string.pattern.base': 'Password must contain at least one letter and one number',
    'any.required': 'Password is required'
  });

const nameSchema = Joi.string()
  .min(2)
  .max(50)
  .required()
  .messages({
    'string.min': 'Name must be at least 2 characters long',
    'string.max': 'Name cannot exceed 50 characters',
    'any.required': 'Name is required'
  });

const roleSchema = Joi.string()
  .valid(...Object.values(USER_ROLES))
  .required()
  .messages({
    'any.only': 'Role must be either parent or mentor',
    'any.required': 'Role is required'
  });

// Signup validation schema
export const signupSchema = Joi.object({
  email: emailSchema,
  password: passwordSchema,
  role: roleSchema,
  profile: Joi.object({
    name: nameSchema,
    phone: Joi.string()
      .pattern(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/)
      .allow('')
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      }),
    bio: Joi.string()
      .max(500)
      .allow('')
      .optional()
      .messages({
        'string.max': 'Bio cannot exceed 500 characters'
      })
  }).required()
});

// Login validation schema
export const loginSchema = Joi.object({
  email: emailSchema,
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  })
});

// Refresh token validation schema
export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'any.required': 'Refresh token is required'
  })
});

// Change password validation schema
export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'any.required': 'Current password is required'
  }),
  newPassword: passwordSchema
});

// Forgot password validation schema
export const forgotPasswordSchema = Joi.object({
  email: emailSchema
});

// Reset password validation schema
export const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    'any.required': 'Reset token is required'
  }),
  password: passwordSchema
});

// Update profile validation schema
export const updateProfileSchema = Joi.object({
  profile: Joi.object({
    name: nameSchema.optional(),
    phone: Joi.string()
      .pattern(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/)
      .allow('')
      .optional(),
    bio: Joi.string()
      .max(500)
      .allow('')
      .optional(),
    avatar: Joi.string().optional()
  }).min(1).messages({
    'object.min': 'At least one field must be provided for update'
  })
});