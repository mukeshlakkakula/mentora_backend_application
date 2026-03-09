// src/config/llm.config.js
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

// LLM Provider Configuration
export const LLM_CONFIG = {
  // Choose your provider: 'gemini', 'openai', 'anthropic', 'openrouter'
  PROVIDER: process.env.LLM_PROVIDER || 'gemini',
  
  // API Keys
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  
  // Model Selection by Provider
  MODELS: {
    gemini: {
      default: 'gemini-3-flash', // Fast, free tier [citation:8]
      pro: 'gemini-2.5-pro',     // More capable, still free [citation:3]
      contextLimit: 250000,       // tokens per minute [citation:8]
    },
    openai: {
      default: 'gpt-4o-mini',     // Cheaper option [citation:1]
      pro: 'gpt-4o',              // More capable
      contextLimit: 128000,
    },
    anthropic: {
      default: 'claude-3-sonnet-4.6', // Mid-tier [citation:6]
      pro: 'claude-3-opus-4.6',       // Top-tier [citation:2]
      contextLimit: 200000,
    },
    openrouter: {
      default: 'google/gemini-3-flash', // Via OpenRouter
      pro: 'anthropic/claude-3.5-sonnet',
      contextLimit: 100000,
    }
  },
  
  // Summarization settings
  SUMMARIZATION: {
    MAX_INPUT_LENGTH: 10000,      // characters (as per requirement)
    MIN_INPUT_LENGTH: 50,         // characters (as per requirement)
    MAX_WORDS: 120,               // max summary words
    FORMAT: 'bullet_points',       // 'bullet_points' or 'paragraph'
    TEMPERATURE: 0.3,              // Lower = more focused
    CACHE_TTL: 24 * 60 * 60        // 24 hours in seconds
  },
  
  // Rate limiting for LLM endpoints
  RATE_LIMIT: {
    WINDOW_MS: 60 * 1000,          // 1 minute
    MAX_REQUESTS: 10                // 10 requests per minute per IP
  }
};

// Validate required configuration
export const validateLLMConfig = () => {
  const provider = LLM_CONFIG.PROVIDER;
  const apiKey = LLM_CONFIG[`${provider.toUpperCase()}_API_KEY`];
  
  if (!apiKey) {
    console.warn(`⚠️  Warning: ${provider.toUpperCase()}_API_KEY not found in environment variables`);
    console.warn(`The LLM summarization endpoint will return mock data until you set the API key.`);
  }
  
  return !!apiKey;
};