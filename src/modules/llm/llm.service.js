// src/modules/llm/llm.service.js
import axios from "axios";
import NodeCache from "node-cache";
import crypto from "crypto";
import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  GEMINI_MAX_TOKENS,
  GEMINI_TEMPERATURE,
  LLM_MIN_TEXT_LENGTH,
  LLM_MAX_TEXT_LENGTH,
} from "../../config/environment.js";
import ApiError from "../../utils/apiError.js";
import logger from "../../utils/logger.js";

// Initialize cache for summaries (TTL: 24 hours)
const summaryCache = new NodeCache({ stdTTL: 24 * 60 * 60 });

class LLMService {
  constructor() {
    this.apiKey = GEMINI_API_KEY;
    this.model = GEMINI_MODEL;
    this.baseUrl = "https://generativelanguage.googleapis.com/v1beta";

    if (!this.apiKey && process.env.NODE_ENV === "production") {
      logger.error("GEMINI_API_KEY is not set in production");
    }
  }

  /**
   * Validate input text
   */
  validateText(text) {
    if (!text || typeof text !== "string") {
      throw ApiError.badRequest("Text is required and must be a string");
    }

    const trimmedText = text.trim();

    if (trimmedText.length === 0) {
      throw ApiError.badRequest("Text cannot be empty");
    }

    if (trimmedText.length < LLM_MIN_TEXT_LENGTH) {
      throw ApiError.badRequest(
        `Text is too short. Minimum length is ${LLM_MIN_TEXT_LENGTH} characters. ` +
        `Current length: ${trimmedText.length}`,
      );
    }

    if (trimmedText.length > LLM_MAX_TEXT_LENGTH) {
      throw ApiError.badRequest(
        `Text is too long. Maximum length is ${LLM_MAX_TEXT_LENGTH} characters. ` +
        `Current length: ${trimmedText.length}`,
      );
    }

    return trimmedText;
  }

  /**
   * Generate cache key from text
   */
  generateCacheKey(text) {
    // Create a simple hash of the text for caching
    const hash = crypto.createHash("md5").update(text).digest("hex");
    return `summary:${hash}`;
  }

  /**
   * Create prompt for summarization
   */
  createSummaryPrompt(text) {
    return {
      contents: [
        {
          parts: [
            {
              text: `Please provide a concise summary of the following text. 
                 The summary should be 3-6 bullet points OR a short paragraph 
                 (maximum 120 words). Be consistent with the format and focus 
                 on the key points.

                 Text to summarize:
                 ${text}

                 Summary:`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: GEMINI_TEMPERATURE,
        maxOutputTokens: GEMINI_MAX_TOKENS,
        topP: 0.8,
        topK: 40,
      },
    };
  }

  /**
   * Call Gemini API for summarization
   */
  async callGeminiAPI(text) {
    try {
      const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`;

      const prompt = this.createSummaryPrompt(text);

      logger.info(
        `Calling Gemini API for summarization. Text length: ${text.length}`,
      );

      const response = await axios.post(url, prompt, {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000, // 30 second timeout
      });

      // Check for API errors
      if (response.data.error) {
        logger.error("Gemini API error:", response.data.error);
        throw new Error(response.data.error.message || "Gemini API error");
      }

      // Extract summary from response
      const summary = response.data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!summary) {
        throw new Error("No summary generated");
      }

      return summary.trim();
    } catch (error) {
      logger.error("Error calling Gemini API:", error);

      if (error.response) {
        // API responded with error
        const status = error.response.status;
        const message = error.response.data?.error?.message || error.message;

        if (status === 429) {
          throw ApiError.tooManyRequests(
            "Rate limit exceeded. Please try again later.",
          );
        } else if (status === 400) {
          throw ApiError.badRequest(
            `Invalid request to Gemini API: ${message}`,
          );
        } else if (status >= 500) {
          throw ApiError.badGateway(`Gemini API service error: ${message}`);
        }
      } else if (error.code === "ECONNABORTED") {
        throw ApiError.badGateway("Gemini API timeout. Please try again.");
      }

      throw ApiError.badGateway("Failed to get response from Gemini API");
    }
  }

  /**
   * Summarize text using Gemini API
   */
  async summarizeText(text) {
    try {
      // Validate input
      const validatedText = this.validateText(text);

      // Check cache first
      const cacheKey = this.generateCacheKey(validatedText);
      const cachedSummary = summaryCache.get(cacheKey);

      if (cachedSummary) {
        logger.info("Returning cached summary");
        return {
          summary: cachedSummary,
          model: `${this.model} (cached)`,
          cached: true,
        };
      }

      // Check if API key is available
      if (!this.apiKey) {
        throw ApiError.internal("Gemini API key is not configured");
      }

      // Call Gemini API
      const summary = await this.callGeminiAPI(validatedText);

      // Store in cache
      summaryCache.set(cacheKey, summary);

      logger.info(`Summary generated successfully. Length: ${summary.length}`);

      return {
        summary,
        model: this.model,
        cached: false,
      };
    } catch (error) {
      logger.error("Summarization failed:", error);

      // Re-throw ApiError instances
      if (error instanceof ApiError) {
        throw error;
      }

      // Convert other errors
      throw ApiError.badGateway("Failed to generate summary: " + error.message);
    }
  }

  /**
   * Alternative: Summarize using OpenAI (commented out for reference)
   */
  /*
  async summarizeWithOpenAI(text) {
    const { OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a helpful assistant that summarizes text.' },
        { role: 'user', content: `Summarize this text in 3-6 bullet points or a short paragraph (max 120 words):\n\n${text}` }
      ],
      temperature: 0.3,
      max_tokens: 500
    });
    
    return response.choices[0].message.content;
  }
  */

  /**
   * Alternative: Summarize with Anthropic (commented out for reference)
   */
  /*
  async summarizeWithAnthropic(text) {
    const Anthropic = (await import('@anthropic-ai/sdk')).default;
    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    
    const response = await anthropic.messages.create({
      model: 'claude-3-sonnet-20241022',
      max_tokens: 500,
      temperature: 0.3,
      messages: [{
        role: 'user',
        content: `Please summarize this text in 3-6 bullet points or a short paragraph (max 120 words):\n\n${text}`
      }]
    });
    
    return response.content[0].text;
  }
  */

  /**
   * Clear cache (for testing)
   */
  clearCache() {
    summaryCache.flushAll();
    logger.info("Summary cache cleared");
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      keys: summaryCache.keys().length,
      hits: summaryCache.getStats().hits,
      misses: summaryCache.getStats().misses,
    };
  }
}

export default new LLMService();
