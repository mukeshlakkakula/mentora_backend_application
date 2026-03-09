// src/modules/lessons/lesson.validation.js
import Joi from 'joi';
import { REGEX, LESSON_STATUS } from '../../constants/index.js';

// Material schema
const materialSchema = Joi.object({
  name: Joi.string().max(100).required(),
  url: Joi.string().uri().required(),
  type: Joi.string().valid('pdf', 'video', 'link', 'document').required()
});

// Create lesson validation schema
export const createLessonSchema = Joi.object({
  title: Joi.string()
    .min(5)
    .max(100)
    .required()
    .messages({
      'string.min': 'Title must be at least 5 characters long',
      'string.max': 'Title cannot exceed 100 characters',
      'any.required': 'Lesson title is required'
    }),
  
  description: Joi.string()
    .min(20)
    .max(2000)
    .required()
    .messages({
      'string.min': 'Description must be at least 20 characters long',
      'string.max': 'Description cannot exceed 2000 characters',
      'any.required': 'Description is required'
    }),
  
  category: Joi.string()
    .valid('Math', 'Science', 'Language', 'Arts', 'Music', 'Sports', 'Technology', 'Other')
    .required()
    .messages({
      'any.only': 'Please select a valid category',
      'any.required': 'Category is required'
    }),
  
  level: Joi.string()
    .valid('Beginner', 'Intermediate', 'Advanced', 'All Levels')
    .default('All Levels'),
  
  duration: Joi.number()
    .integer()
    .min(15)
    .max(480)
    .required()
    .messages({
      'number.min': 'Duration must be at least 15 minutes',
      'number.max': 'Duration cannot exceed 8 hours',
      'any.required': 'Duration is required'
    }),
  
  price: Joi.number()
    .min(0)
    .default(0),
  
  currency: Joi.string()
    .valid('USD', 'EUR', 'GBP', 'INR')
    .default('USD'),
  
  maxStudents: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .required()
    .messages({
      'number.min': 'At least 1 student is required',
      'number.max': 'Cannot exceed 100 students',
      'any.required': 'Maximum students is required'
    }),
  
  prerequisites: Joi.array()
    .items(Joi.string().max(100))
    .optional(),
  
  learningObjectives: Joi.array()
    .items(Joi.string().max(200))
    .min(1)
    .required()
    .messages({
      'array.min': 'At least one learning objective is required'
    }),
  
  materials: Joi.array()
    .items(materialSchema)
    .optional(),
  
  tags: Joi.array()
    .items(Joi.string().max(30))
    .max(10)
    .optional(),
  
  status: Joi.string()
    .valid(...Object.values(LESSON_STATUS))
    .default(LESSON_STATUS.DRAFT),
  
  coverImage: Joi.string()
    .uri()
    .optional()
});

// Update lesson validation schema
export const updateLessonSchema = Joi.object({
  title: Joi.string().min(5).max(100).optional(),
  description: Joi.string().min(20).max(2000).optional(),
  category: Joi.string().valid('Math', 'Science', 'Language', 'Arts', 'Music', 'Sports', 'Technology', 'Other').optional(),
  level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced', 'All Levels').optional(),
  duration: Joi.number().integer().min(15).max(480).optional(),
  price: Joi.number().min(0).optional(),
  currency: Joi.string().valid('USD', 'EUR', 'GBP', 'INR').optional(),
  maxStudents: Joi.number().integer().min(1).max(100).optional(),
  prerequisites: Joi.array().items(Joi.string().max(100)).optional(),
  learningObjectives: Joi.array().items(Joi.string().max(200)).optional(),
  materials: Joi.array().items(materialSchema).optional(),
  tags: Joi.array().items(Joi.string().max(30)).max(10).optional(),
  status: Joi.string().valid(...Object.values(LESSON_STATUS)).optional(),
  coverImage: Joi.string().uri().optional()
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});

// Lesson query validation
export const lessonQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  status: Joi.string().valid(...Object.values(LESSON_STATUS)).optional(),
  includeInactive: Joi.boolean().default(false)
});

// Published lessons query validation
export const publishedLessonQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  category: Joi.string().valid('Math', 'Science', 'Language', 'Arts', 'Music', 'Sports', 'Technology', 'Other').optional(),
  level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced', 'All Levels').optional(),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
  search: Joi.string().max(100).optional(),
  sortBy: Joi.string().valid('rating', 'price_asc', 'price_desc', 'newest', 'popular').default('rating')
});

// Lesson ID param validation
export const lessonIdSchema = Joi.object({
  id: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid lesson ID format'
  })
});

// Publish lesson validation
export const publishLessonSchema = Joi.object({
  action: Joi.string().valid('publish', 'archive').required()
});