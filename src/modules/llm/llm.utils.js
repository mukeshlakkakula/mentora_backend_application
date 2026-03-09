// src/modules/llm/llm.utils.js
import crypto from 'crypto';
import NodeCache from 'node-cache';
import { LLM_CONFIG } from '../../config/llm.config.js';

// Initialize cache for summaries
export const summaryCache = new NodeCache({ 
  stdTTL: LLM_CONFIG.SUMMARIZATION.CACHE_TTL,
  checkperiod: 600 // Check for expired keys every 10 minutes
});

/**
 * Generate cache key from text to avoid re-processing
 */
export const generateCacheKey = (text, options = {}) => {
  const data = JSON.stringify({ text, ...options });
  return crypto.createHash('md5').update(data).digest('hex');
};

/**
 * Count words in a string
 */
export const countWords = (text) => {
  return text.trim().split(/\s+/).length;
};

/**
 * Count characters in a string
 */
export const countCharacters = (text) => {
  return text.length;
};

/**
 * Truncate text to maximum length
 */
export const truncateText = (text, maxLength = LLM_CONFIG.SUMMARIZATION.MAX_INPUT_LENGTH) => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

/**
 * Estimate token count (rough approximation)
 * English: ~4 characters per token on average
 */
export const estimateTokens = (text) => {
  return Math.ceil(text.length / 4);
};

/**
 * Format summary based on requested format
 */
export const formatSummary = (summary, format = LLM_CONFIG.SUMMARIZATION.FORMAT) => {
  if (format === 'bullet_points') {
    // If summary is already in bullet points, return as is
    if (summary.includes('•') || summary.includes('-') || summary.includes('*')) {
      return summary;
    }
    
    // Convert paragraph to bullet points
    const sentences = summary.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const bulletPoints = sentences.map(s => `• ${s.trim()}`).join('\n');
    
    // Limit to 3-6 bullet points
    const lines = bulletPoints.split('\n');
    if (lines.length > 6) {
      return lines.slice(0, 6).join('\n');
    }
    return bulletPoints;
  }
  
  // Paragraph format - ensure it's under max words
  const wordCount = countWords(summary);
  if (wordCount <= LLM_CONFIG.SUMMARIZATION.MAX_WORDS) {
    return summary;
  }
  
  // Truncate to max words
  const words = summary.split(/\s+/);
  return words.slice(0, LLM_CONFIG.SUMMARIZATION.MAX_WORDS).join(' ') + '...';
};

/**
 * Create summarization prompt
 */
export const createSummaryPrompt = (text, format = 'bullet_points') => {
  const formatInstruction = format === 'bullet_points' 
    ? 'Provide the summary as 3-6 bullet points. Each bullet point should be concise and start with a bullet symbol (•).'
    : 'Provide the summary as a single paragraph of no more than 120 words.';
  
  return `Please summarize the following text. ${formatInstruction}

Text to summarize:
"""
${text}
"""

Summary:`;
};

/**
 * Mock summarization for testing (when no API key)
 */
export const mockSummarize = (text) => {
  const words = text.split(/\s+/);
  const wordCount = words.length;
  
  if (wordCount < 20) {
    return "• This text is too short for a meaningful summary.\n• Please provide more content (at least 50 characters as per requirements).";
  }
  
  // Generate mock summary based on first few sentences
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const mockBullets = sentences.slice(0, 4).map(s => {
    const trimmed = s.trim();
    return `• ${trimmed.substring(0, Math.min(100, trimmed.length))}...`;
  });
  
  return mockBullets.join('\n');
};

/**
 * Retry mechanism for API calls
 */
export const withRetry = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on client errors (4xx)
      if (error.response?.status >= 400 && error.response?.status < 500) {
        throw error;
      }
      
      // Wait before retrying
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
      }
    }
  }
  
  throw lastError;
};