// src/modules/sessions/session.controller.js
import sessionService from './session.service.js';
import ApiResponse from '../../utils/apiResponse.js';
import logger from '../../utils/logger.js';

class SessionController {
  /**
   * POST /sessions
   * Create a new session (mentor only)
   */
  async createSession(req, res, next) {
    try {
      const mentorId = req.userId;
      const session = await sessionService.createSession(mentorId, req.body);
      
      logger.info(`Session created: ${session.title} by mentor: ${mentorId}`);
      
      return res
        .status(201)
        .json(ApiResponse.created({ session }, 'Session created successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /sessions/upcoming
   * Get upcoming sessions (public)
   */
  async getUpcomingSessions(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const sessions = await sessionService.getUpcomingSessions(limit);
      
      return res.json(ApiResponse.success({ sessions }, 'Upcoming sessions retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /sessions/mentor
   * Get mentor's sessions
   */
  async getMentorSessions(req, res, next) {
    try {
      const mentorId = req.userId;
      const queryParams = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status,
        startDate: req.query.startDate,
        endDate: req.query.endDate
      };

      const result = await sessionService.getMentorSessions(mentorId, queryParams);
      
      return res.json(ApiResponse.success(result, 'Sessions retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /sessions/lesson/:lessonId
   * Get sessions for a specific lesson
   */
  async getLessonSessions(req, res, next) {
    try {
      const { lessonId } = req.params;
      const queryParams = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        upcoming: req.query.upcoming === 'true'
      };

      const result = await sessionService.getLessonSessions(lessonId, queryParams);
      
      return res.json(ApiResponse.success(result, 'Lesson sessions retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /sessions/:id
   * Get session by ID
   */
  async getSessionById(req, res, next) {
    try {
      const sessionId = req.params.id;
      const userId = req.userId;
      const userRole = req.userRole;
      
      const session = await sessionService.getSessionById(sessionId, userId, userRole);
      
      return res.json(ApiResponse.success({ session }, 'Session retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /sessions/:id
   * Update session
   */
  async updateSession(req, res, next) {
    try {
      const mentorId = req.userId;
      const sessionId = req.params.id;
      
      const session = await sessionService.updateSession(sessionId, mentorId, req.body);
      
      logger.info(`Session updated: ${session.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success({ session }, 'Session updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /sessions/:id
   * Delete session
   */
  async deleteSession(req, res, next) {
    try {
      const mentorId = req.userId;
      const sessionId = req.params.id;
      
      const session = await sessionService.deleteSession(sessionId, mentorId);
      
      logger.info(`Session deleted: ${session.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success(null, 'Session deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /sessions/:id/cancel
   * Cancel session
   */
  async cancelSession(req, res, next) {
    try {
      const mentorId = req.userId;
      const sessionId = req.params.id;
      const { reason } = req.body;
      
      const session = await sessionService.cancelSession(sessionId, mentorId, reason);
      
      logger.info(`Session cancelled: ${session.title} by mentor: ${mentorId}`);
      
      return res.json(ApiResponse.success({ session }, 'Session cancelled successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /sessions/:id/attendance
   * Mark attendance for a student
   */
  async markAttendance(req, res, next) {
    try {
      const mentorId = req.userId;
      const sessionId = req.params.id;
      const { studentId, attended } = req.body;
      
      const session = await sessionService.markAttendance(sessionId, mentorId, studentId, attended);
      
      logger.info(`Attendance marked for session: ${sessionId}`);
      
      return res.json(ApiResponse.success({ session }, 'Attendance marked successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /sessions/:id/attendance/bulk
   * Bulk mark attendance
   */
  async bulkMarkAttendance(req, res, next) {
    try {
      const mentorId = req.userId;
      const sessionId = req.params.id;
      const { attendees } = req.body;
      
      const sessions = await sessionService.bulkMarkAttendance(sessionId, mentorId, attendees);
      
      logger.info(`Bulk attendance marked for session: ${sessionId}`);
      
      return res.json(ApiResponse.success({ sessions }, 'Attendance marked successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /sessions/:id/recordings
   * Add recording to session
   */
  async addRecording(req, res, next) {
    try {
      const mentorId = req.userId;
      const sessionId = req.params.id;
      const { recordings } = req.body;
      
      const session = await sessionService.addRecording(sessionId, mentorId, recordings);
      
      logger.info(`Recording added to session: ${sessionId}`);
      
      return res.json(ApiResponse.success({ session }, 'Recording added successfully'));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /sessions/stats
   * Get session statistics
   */
  async getSessionStats(req, res, next) {
    try {
      const mentorId = req.userRole === 'mentor' ? req.userId : null;
      const stats = await sessionService.getSessionStats(mentorId);
      
      return res.json(ApiResponse.success({ stats }, 'Session statistics retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export default new SessionController();