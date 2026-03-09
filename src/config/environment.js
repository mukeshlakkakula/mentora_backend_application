// src/config/environment.js
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, "../../.env") });

// Define required environment variables
const requiredEnvVars = [
  "NODE_ENV",
  "PORT",
  "MONGODB_URI",
  "JWT_SECRET",
  "JWT_EXPIRE",
  "COOKIE_SECRET",
];

// Check for missing environment variables
requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
});

// Export validated configuration
export const NODE_ENV = process.env.NODE_ENV;
export const PORT = parseInt(process.env.PORT, 10);
export const MONGODB_URI = process.env.MONGODB_URI;
export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_EXPIRE = process.env.JWT_EXPIRE;
export const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || "10", 10);
export const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";
export const COOKIE_SECRET = process.env.COOKIE_SECRET; // Add this

// Cookie security - set to true in production with HTTPS
export const COOKIE_SECURE =
  process.env.COOKIE_SECURE === "true" || NODE_ENV === "production";

// Rate limiting
export const RATE_LIMIT_WINDOW_MS = parseInt(
  process.env.RATE_LIMIT_WINDOW_MS || "900000",
  10,
);
export const RATE_LIMIT_MAX_REQUESTS = parseInt(
  process.env.RATE_LIMIT_MAX_REQUESTS || "100",
  10,
);

// LLM Configuration - GEMINI (NEW)
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
export const GEMINI_MAX_TOKENS = parseInt(
  process.env.GEMINI_MAX_TOKENS || "1000",
  10,
);
export const GEMINI_TEMPERATURE = parseFloat(
  process.env.GEMINI_TEMPERATURE || "0.3",
);

// LLM Rate Limiting (NEW)
export const LLM_RATE_LIMIT_WINDOW_MS = parseInt(
  process.env.LLM_RATE_LIMIT_WINDOW_MS || "60000",
  10,
);
export const LLM_RATE_LIMIT_MAX_REQUESTS = parseInt(
  process.env.LLM_RATE_LIMIT_MAX_REQUESTS || "20",
  10,
);

// Text Validation (NEW)
export const LLM_MIN_TEXT_LENGTH = parseInt(
  process.env.LLM_MIN_TEXT_LENGTH || "50",
  10,
);
export const LLM_MAX_TEXT_LENGTH = parseInt(
  process.env.LLM_MAX_TEXT_LENGTH || "10000",
  10,
);
// Validate environment
export const isDevelopment = NODE_ENV === "development";
export const isProduction = NODE_ENV === "production";
export const isTest = NODE_ENV === "test";
// Validate Gemini API key in production
if (isProduction && !GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY is required in production");
  process.exit(1);
}
