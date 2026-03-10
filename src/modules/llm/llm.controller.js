// src/modules/llm/llm.controller.js
import llmService from "./llm.service.js";
import ApiResponse from "../../utils/apiResponse.js";
import logger from "../../utils/logger.js";

class LLMController {
  /**
   * POST /llm/summarize
   * Summarize text using LLM
   */
  async summarize(req, res, next) {
    try {
      const { text } = req.body;

      // Log request (without exposing full text in production)
      if (process.env.NODE_ENV === "development") {
        logger.info(
          `Summarize request received. Text length: ${text?.length || 0}`,
        );
      } else {
        logger.info("Summarize request received");
      }

      // Call service to summarize
      const result = await llmService.summarizeText(text);

      // Log success
      logger.info(`Summary generated successfully using ${result.model}`);

      // Return response
      return res.json(
        ApiResponse.success(
          {
            summary: result.summary,
            model: result.model,
            cached: result.cached || false,
          },
          "Text summarized successfully",
        ),
      );
    } catch (error) {
      // Log error (without exposing sensitive info)
      logger.error("Summarization failed:", {
        message: error.message,
        statusCode: error.statusCode,
      });

      next(error);
    }
  }

  /**
   * GET /llm/stats
   * Get LLM service statistics (for monitoring)
   */
  async getStats(req, res, next) {
    try {
      // Only accessible in development or by admins
      if (process.env.NODE_ENV !== "development" && req.userRole !== "mentor") {
        return res.status(403).json(ApiResponse.error("Access denied"));
      }

      const stats = llmService.getCacheStats();

      return res.json(
        ApiResponse.success(
          {
            cache: stats,
            model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
            limits: {
              minTextLength: parseInt(process.env.LLM_MIN_TEXT_LENGTH || "50"),
              maxTextLength: parseInt(
                process.env.LLM_MAX_TEXT_LENGTH || "10000",
              ),
            },
          },
          "LLM stats retrieved",
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /llm/clear-cache
   * Clear summary cache (admin only)
   */
  async clearCache(req, res, next) {
    try {
      // Only mentors can clear cache
      if (req.userRole !== "mentor") {
        return res.status(403).json(ApiResponse.error("Access denied"));
      }

      llmService.clearCache();

      return res.json(ApiResponse.success(null, "Cache cleared successfully"));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /llm/health
   * Check LLM service health
   */
  async healthCheck(req, res, next) {
    try {
      const apiKeyConfigured = !!process.env.GEMINI_API_KEY;

      const health = {
        status: apiKeyConfigured ? "available" : "unavailable",
        model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
        apiKeyConfigured,
        cacheSize: llmService.getCacheStats().keys,
      };

      // If no API key, return 503 Service Unavailable
      if (!apiKeyConfigured) {
        return res
          .status(503)
          .json(ApiResponse.error("LLM service not configured", health));
      }

      return res.json(ApiResponse.success(health, "LLM service health check"));
    } catch (error) {
      next(error);
    }
  }
}

export default new LLMController();
