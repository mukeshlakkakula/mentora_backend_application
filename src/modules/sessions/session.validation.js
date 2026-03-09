// src/modules/sessions/session.validation.js
import Joi from 'joi';
import { REGEX, SESSION_STATUS } from '../../constants/index.js';

// Meeting details schema
const meetingDetailsSchema = Joi.object({
  platform: Joi.string().valid('Zoom', 'Google Meet', 'Microsoft Teams', 'Other'),
  meetingId: Joi.string().max(100),
  password: Joi.string().max(50),
  additionalInfo: Joi.string().max(500)
});

// Material schema
const materialSchema = Joi.object({
  name: Joi.string().max(100).required(),
  url: Joi.string().uri().required(),
  type: Joi.string().valid('pdf', 'video', 'link', 'document', 'presentation').required()
});

// Recording schema
const recordingSchema = Joi.object({
  title: Joi.string().max(100).required(),
  url: Joi.string().uri().required(),
  duration: Joi.number().integer().min(1),
  uploadedAt: Joi.date().default(Date.now)
});

// Create session validation schema
export const createSessionSchema = Joi.object({
  lessonId: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid lesson ID format',
    'any.required': 'Lesson ID is required'
  }),
  
  title: Joi.string()
    .min(5)
    .max(100)
    .required()
    .messages({
      'string.min': 'Title must be at least 5 characters',
      'string.max': 'Title cannot exceed 100 characters',
      'any.required': 'Session title is required'
    }),
  
  description: Joi.string()
    .max(500)
    .optional()
    .allow(''),
  
  date: Joi.date()
    .min(new Date())
    .required()
    .messages({
      'date.min': 'Session date must be in the future',
      'any.required': 'Session date is required'
    }),
  
  startTime: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide valid time in HH:MM format (e.g., 14:30)',
      'any.required': 'Start time is required'
    }),
  
  endTime: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .custom((value, helpers) => {
      const start = helpers.state.ancestors[0].startTime;
      if (start && value <= start) {
        return helpers.error('any.invalid');
      }
      return value;
    })
    .messages({
      'string.pattern.base': 'Please provide valid time in HH:MM format',
      'any.required': 'End time is required',
      'any.invalid': 'End time must be after start time'
    }),
  
  topic: Joi.string()
    .max(200)
    .required()
    .messages({
      'any.required': 'Topic is required'
    }),
  
  summary: Joi.string()
    .max(2000)
    .optional()
    .allow(''),
  
  meetingLink: Joi.string()
    .uri()
    .optional()
    .allow(''),
  
  meetingDetails: meetingDetailsSchema.optional(),
  
  materials: Joi.array()
    .items(materialSchema)
    .max(20)
    .optional(),
  
  capacity: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .required()
    .messages({
      'number.min': 'Capacity must be at least 1',
      'number.max': 'Capacity cannot exceed 100',
      'any.required': 'Capacity is required'
    }),
  
  status: Joi.string()
    .valid(...Object.values(SESSION_STATUS))
    .default(SESSION_STATUS.SCHEDULED)
});

// Update session validation schema
export const updateSessionSchema = Joi.object({
  title: Joi.string().min(5).max(100).optional(),
  description: Joi.string().max(500).optional().allow(''),
  date: Joi.date().min(new Date()).optional(),
  startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  topic: Joi.string().max(200).optional(),
  summary: Joi.string().max(2000).optional().allow(''),
  meetingLink: Joi.string().uri().optional().allow(''),
  meetingDetails: meetingDetailsSchema.optional(),
  materials: Joi.array().items(materialSchema).max(20).optional(),
  capacity: Joi.number().integer().min(1).max(100).optional(),
  status: Joi.string().valid(...Object.values(SESSION_STATUS)).optional()
}).min(1).messages({
  'object.min': 'At least one field must be provided for update'
});

// Session query validation
export const sessionQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  status: Joi.string().valid(...Object.values(SESSION_STATUS)).optional(),
  upcoming: Joi.boolean().default(false),
  startDate: Joi.date().optional(),
  endDate: Joi.date().min(Joi.ref('startDate')).optional()
});

// Attendance validation
export const attendanceSchema = Joi.object({
  studentId: Joi.string().pattern(REGEX.OBJECT_ID).required(),
  attended: Joi.boolean().required()
});

// Bulk attendance validation
export const bulkAttendanceSchema = Joi.object({
  attendees: Joi.array().items(
    Joi.object({
      studentId: Joi.string().pattern(REGEX.OBJECT_ID).required(),
      attended: Joi.boolean().required()
    })
  ).min(1).required()
});

// Recording validation
export const addRecordingSchema = Joi.object({
  recordings: Joi.array().items(recordingSchema).min(1).required()
});

// Session ID param validation
export const sessionIdSchema = Joi.object({
  id: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    'string.pattern.base': 'Invalid session ID format'
  })
});