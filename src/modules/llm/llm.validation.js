// src/modules/llm/llm.validation.js
import Joi from "joi";
import {
  LLM_MIN_TEXT_LENGTH,
  LLM_MAX_TEXT_LENGTH,
} from "../../config/environment.js";

export const summarizeSchema = Joi.object({
  text: Joi.string()
    .required()
    .min(LLM_MIN_TEXT_LENGTH)
    .max(LLM_MAX_TEXT_LENGTH)
    .messages({
      "string.base": "Text must be a string",
      "string.empty": "Text cannot be empty",
      "any.required": "Text is required",
      "string.min": `Text is too short. Minimum length is ${LLM_MIN_TEXT_LENGTH} characters`,
      "string.max": `Text is too long. Maximum length is ${LLM_MAX_TEXT_LENGTH} characters`,
    }),
});

// Optional: Schema for batch summarization (future enhancement)
export const batchSummarizeSchema = Joi.object({
  texts: Joi.array()
    .items(Joi.string().min(LLM_MIN_TEXT_LENGTH).max(LLM_MAX_TEXT_LENGTH))
    .min(1)
    .max(5)
    .required()
    .messages({
      "array.min": "At least one text is required",
      "array.max": "Maximum 5 texts per batch request",
    }),
});
