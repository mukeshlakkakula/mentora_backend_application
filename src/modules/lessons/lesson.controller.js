// src/modules/lessons/lesson.controller.js
import lessonService from './lesson.service.js';
import ApiResponse from '../../utils/apiResponse.js';
import logger from '../../utils/logger.js';

class LessonController {
  /**
   * POST /lessons
   * Create a new lesson (mentor only)
   */
  async createLesson(req, res, next) {
    try {
      const mentorId = req.userId;
      const lesson = await lessonService.createLesson(mentorId, req.body);
      
      logger.info(`Lesson created: ${lesson.title} by mentor: ${mentorId}`);
      
      return res
        .status(201)
        .json(ApiResponse.created({ lesson }, 'Lesson created successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /lessons/mentor
   * Get all lessons for the authenticated mentor
   */
  async getMentorLessons(req, res, next) {
    try {
      const mentorId = req.userId;
      const queryParams = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status,
        includeInactive: req.query.includeInactive === 'true'
      };

      const result = await lessonService.getMentorLessons(mentorId, queryParams);
      
      return res.json(ApiResponse.success(result, 'Lessons retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /lessons/published
   * Get all published lessons (public)
   */
  async getPublishedLessons(req, res, next) {
    try {
      const queryParams = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        category: req.query.category,
        level: req.query.level,
        minPrice: req.query.minPrice,
        maxPrice: req.query.maxPrice,
        search: req.query.search,
        sortBy: req.query.sortBy
      };

      const result = await lessonService.getPublishedLessons(queryParams);
      
      return res.json(ApiResponse.success(result, 'Lessons retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /lessons/categories
   * Get lesson categories with stats
   */
  async getCategories(req, res, next) {
    try {
      const categories = await lessonService.getCategories();
      
      return res.json(ApiResponse.success({ categories }, 'Categories retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /lessons/:id
   * Get a specific lesson by ID
   */
  async getLessonById(req, res, next) {
    try {
      const lessonId = req.params.id;
      const userId = req.userId;
      const userRole = req.userRole;
      
      const lesson = await lessonService.getLessonById(lessonId, userId, userRole);
      
      return res.json(ApiResponse.success({ lesson }, 'Lesson retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /lessons/:id/public
   * Get a public lesson (no auth required)
   */
  async getPublicLesson(req, res, next) {
    try {
      const lessonId = req.params.id;
      
      const lesson = await lessonService.getPublicLesson(lessonId);
      
      return res.json(ApiResponse.success({ lesson }, 'Lesson retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /lessons/:id
   * Update a lesson
   */
  async updateLesson(req, res, next) {
    try {
      const mentorId = req.userId;
      const lessonId = req.params.id;
      
      const lesson = await lessonService.updateLesson(lessonId, mentorId, req.body);
      
      logger.info(`Lesson updated: ${lesson.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success({ lesson }, 'Lesson updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /lessons/:id
   * Soft delete a lesson
   */
  async deleteLesson(req, res, next) {
    try {
      const mentorId = req.userId;
      const lessonId = req.params.id;
      
      const lesson = await lessonService.deleteLesson(lessonId, mentorId);
      
      logger.info(`Lesson deleted: ${lesson.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success(null, 'Lesson deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /lessons/:id/publish
   * Publish a lesson
   */
  async publishLesson(req, res, next) {
    try {
      const mentorId = req.userId;
      const lessonId = req.params.id;
      
      const lesson = await lessonService.publishLesson(lessonId, mentorId);
      
      logger.info(`Lesson published: ${lesson.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success({ lesson }, 'Lesson published successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /lessons/:id/archive
   * Archive a lesson
   */
  async archiveLesson(req, res, next) {
    try {
      const mentorId = req.userId;
      const lessonId = req.params.id;
      
      const lesson = await lessonService.archiveLesson(lessonId, mentorId);
      
      logger.info(`Lesson archived: ${lesson.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success({ lesson }, 'Lesson archived successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export default new LessonController();