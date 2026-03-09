// src/modules/students/student.validation.js
import Joi from "joi";
import { REGEX } from "../../constants/index.js";

// Common validation rules
const nameSchema = Joi.string().min(2).max(50).required().messages({
  "string.min": "Name must be at least 2 characters long",
  "string.max": "Name cannot exceed 50 characters",
  "any.required": "Student name is required",
});

const gradeSchema = Joi.string()
  .valid(
    "Kindergarten",
    "1st",
    "2nd",
    "3rd",
    "4th",
    "5th",
    "6th",
    "7th",
    "8th",
    "9th",
    "10th",
    "11th",
    "12th",
    "College",
    "Other",
  )
  .optional()
  .allow("")
  .messages({
    "any.only": "Please select a valid grade",
  });

const ageSchema = Joi.number().integer().min(3).max(100).optional().messages({
  "number.min": "Age must be at least 3",
  "number.max": "Age cannot exceed 100",
});

const phoneSchema = Joi.string()
  .pattern(REGEX.PHONE)
  .optional()
  .allow("")
  .messages({
    "string.pattern.base": "Please provide a valid phone number",
  });

// Emergency contact schema
const emergencyContactSchema = Joi.object({
  name: Joi.string().max(50).optional().allow(""),
  relationship: Joi.string().max(30).optional().allow(""),
  phone: phoneSchema,
});

// Create student validation schema
export const createStudentSchema = Joi.object({
  name: nameSchema,
  grade: gradeSchema,
  age: ageSchema,
  dateOfBirth: Joi.date().max("now").optional(),
  school: Joi.string().max(100).optional().allow(""),
  interests: Joi.array().items(Joi.string().max(30)).optional(),
  learningGoals: Joi.string().max(500).optional().allow(""),
  specialNeeds: Joi.string().max(500).optional().allow(""),
  emergencyContact: emergencyContactSchema.optional(),
  notes: Joi.string().max(1000).optional().allow(""),
});

// Update student validation schema
export const updateStudentSchema = Joi.object({
  name: nameSchema.optional(),
  grade: gradeSchema.optional(),
  age: ageSchema.optional(),
  dateOfBirth: Joi.date().max("now").optional(),
  school: Joi.string().max(100).optional().allow(""),
  interests: Joi.array().items(Joi.string().max(30)).optional(),
  learningGoals: Joi.string().max(500).optional().allow(""),
  specialNeeds: Joi.string().max(500).optional().allow(""),
  emergencyContact: emergencyContactSchema.optional(),
  notes: Joi.string().max(1000).optional().allow(""),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });

// Query parameters validation
export const studentQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  includeInactive: Joi.boolean().default(false),
  search: Joi.string().max(100).allow("").optional(),
}).custom((value, helpers) => {
  // Convert string 'true'/'false' to boolean if needed
  if (typeof value.includeInactive === "string") {
    value.includeInactive = value.includeInactive === "true";
  }
  return value;
});
// Student ID param validation
export const studentIdSchema = Joi.object({
  id: Joi.string().pattern(REGEX.OBJECT_ID).required().messages({
    "string.pattern.base": "Invalid student ID format",
  }),
});
