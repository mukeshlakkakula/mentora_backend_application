// src/modules/lessons/lesson.service.js
import lessonRepository from './lesson.repository.js';
import ApiError from '../../utils/apiError.js';
import { LESSON_STATUS } from '../../constants/index.js';

class LessonService {
  /**
   * Create a new lesson
   */
  async createLesson(mentorId, lessonData) {
    const lessonWithMentor = {
      ...lessonData,
      mentorId
    };

    const lesson = await lessonRepository.create(lessonWithMentor);
    return lesson;
  }

  /**
   * Get lesson by ID
   */
  async getLessonById(lessonId, userId, userRole) {
    const lesson = await lessonRepository.findById(lessonId);
    
    // If user is mentor, check ownership
    if (userRole === 'mentor' && !lesson.isOwnedByMentor(userId)) {
      throw ApiError.forbidden('You do not have permission to view this lesson');
    }
    
    return lesson;
  }

  /**
   * Get public lesson (for anyone)
   */
  async getPublicLesson(lessonId) {
    const lesson = await lessonRepository.findById(lessonId);
    
    // Only return if published
    if (lesson.status !== LESSON_STATUS.PUBLISHED) {
      throw ApiError.notFound('Lesson not found');
    }
    
    return lesson;
  }

  /**
   * Get mentor's lessons
   */
  async getMentorLessons(mentorId, queryParams) {
    const { page, limit, status, includeInactive } = queryParams;
    
    const result = await lessonRepository.findByMentor(mentorId, {
      page,
      limit,
      status,
      includeInactive
    });
    
    return result;
  }

  /**
   * Get published lessons with filters
   */
  async getPublishedLessons(queryParams) {
    const result = await lessonRepository.findPublished(queryParams);
    return result;
  }

  /**
   * Update lesson
   */
  async updateLesson(lessonId, mentorId, updateData) {
    const lesson = await lessonRepository.update(lessonId, updateData, mentorId);
    return lesson;
  }

  /**
   * Delete lesson (soft delete)
   */
  async deleteLesson(lessonId, mentorId) {
    const lesson = await lessonRepository.delete(lessonId, mentorId);
    return lesson;
  }

  /**
   * Publish lesson
   */
  async publishLesson(lessonId, mentorId) {
    const lesson = await lessonRepository.publish(lessonId, mentorId);
    return lesson;
  }

  /**
   * Archive lesson
   */
  async archiveLesson(lessonId, mentorId) {
    const lesson = await lessonRepository.archive(lessonId, mentorId);
    return lesson;
  }

  /**
   * Get lesson categories with stats
   */
  async getCategories() {
    const categories = await lessonRepository.getCategories();
    return categories;
  }

  /**
   * Verify lesson ownership
   */
  async verifyOwnership(lessonId, mentorId) {
    return await lessonRepository.verifyOwnership(lessonId, mentorId);
  }

  /**
   * Increment booking count
   */
  async incrementBookings(lessonId) {
    await lessonRepository.updateStats(lessonId);
  }
}

export default new LessonService();