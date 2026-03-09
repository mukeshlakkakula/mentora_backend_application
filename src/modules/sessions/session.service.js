// src/modules/sessions/session.service.js
import sessionRepository from './session.repository.js';
import lessonRepository from '../lessons/lesson.repository.js';
import ApiError from '../../utils/apiError.js';
import { SESSION_STATUS } from '../../constants/index.js';
import moment from 'moment';

class SessionService {
  /**
   * Create a new session
   */
  async createSession(mentorId, sessionData) {
    // Verify mentor owns the lesson
    const lesson = await lessonRepository.findById(sessionData.lessonId);
    
    if (!lesson.isOwnedByMentor(mentorId)) {
      throw ApiError.forbidden('You do not have permission to create sessions for this lesson');
    }
    
    // Check for overlapping sessions
    await this.checkOverlappingSessions(mentorId, sessionData);
    
    const sessionWithMentor = {
      ...sessionData,
      createdBy: mentorId
    };
    
    const session = await sessionRepository.create(sessionWithMentor);
    return session;
  }

  /**
   * Check for overlapping sessions
   */
  async checkOverlappingSessions(mentorId, sessionData) {
    const sessionDate = new Date(sessionData.date);
    const startDateTime = moment(sessionDate)
      .set('hour', parseInt(sessionData.startTime.split(':')[0]))
      .set('minute', parseInt(sessionData.startTime.split(':')[1]));
    
    const endDateTime = moment(sessionDate)
      .set('hour', parseInt(sessionData.endTime.split(':')[0]))
      .set('minute', parseInt(sessionData.endTime.split(':')[1]));
    
    // Find existing sessions on the same day
    const existingSessions = await sessionRepository.findByMentor(mentorId, {
      startDate: sessionDate,
      endDate: sessionDate,
      status: SESSION_STATUS.SCHEDULED
    });
    
    for (const session of existingSessions.sessions) {
      const existingStart = moment(session.date)
        .set('hour', parseInt(session.startTime.split(':')[0]))
        .set('minute', parseInt(session.startTime.split(':')[1]));
      
      const existingEnd = moment(session.date)
        .set('hour', parseInt(session.endTime.split(':')[0]))
        .set('minute', parseInt(session.endTime.split(':')[1]));
      
      // Check for overlap
      if (startDateTime.isBefore(existingEnd) && endDateTime.isAfter(existingStart)) {
        throw ApiError.conflict('Session overlaps with an existing session');
      }
    }
  }

  /**
   * Get session by ID
   */
  async getSessionById(sessionId, userId, userRole) {
    const session = await sessionRepository.findById(sessionId);
    
    // If user is mentor, verify ownership
    if (userRole === 'mentor' && session.createdBy.toString() !== userId.toString()) {
      throw ApiError.forbidden('You do not have permission to view this session');
    }
    
    return session;
  }

  /**
   * Get sessions by lesson
   */
  async getLessonSessions(lessonId, queryParams) {
    const result = await sessionRepository.findByLesson(lessonId, queryParams);
    return result;
  }

  /**
   * Get mentor sessions
   */
  async getMentorSessions(mentorId, queryParams) {
    const result = await sessionRepository.findByMentor(mentorId, queryParams);
    return result;
  }

  /**
   * Get upcoming sessions
   */
  async getUpcomingSessions(limit = 10) {
    const sessions = await sessionRepository.findUpcoming(limit);
    return sessions;
  }

  /**
   * Update session
   */
  async updateSession(sessionId, mentorId, updateData) {
    // Check for overlapping if time/date changed
    if (updateData.date || updateData.startTime || updateData.endTime) {
      const currentSession = await sessionRepository.findById(sessionId);
      
      const updatedSessionData = {
        date: updateData.date || currentSession.date,
        startTime: updateData.startTime || currentSession.startTime,
        endTime: updateData.endTime || currentSession.endTime
      };
      
      await this.checkOverlappingSessions(mentorId, updatedSessionData);
    }
    
    const session = await sessionRepository.update(sessionId, updateData, mentorId);
    return session;
  }

  /**
   * Delete session
   */
  async deleteSession(sessionId, mentorId) {
    const session = await sessionRepository.delete(sessionId, mentorId);
    return session;
  }

  /**
   * Cancel session
   */
  async cancelSession(sessionId, mentorId, reason) {
    const session = await sessionRepository.cancel(sessionId, mentorId, reason);
    
    // TODO: Notify all booked students about cancellation
    // This would typically send emails/push notifications
    
    return session;
  }

  /**
   * Mark attendance
   */
  async markAttendance(sessionId, mentorId, studentId, attended) {
    // Verify session belongs to mentor
    const session = await sessionRepository.findById(sessionId);
    const sessionMentorIdStr = (session.createdBy._id || session.createdBy).toString();
    const mentorIdStr = (mentorId._id || mentorId).toString();

    if (sessionMentorIdStr !== mentorIdStr) {
      throw ApiError.forbidden('You do not have permission to mark attendance for this session');
    }
    
    const updatedSession = await sessionRepository.markAttendance(sessionId, studentId, attended);
    return updatedSession;
  }

  /**
   * Bulk mark attendance
   */
  async bulkMarkAttendance(sessionId, mentorId, attendees) {
    // Verify session belongs to mentor
    const session = await sessionRepository.findById(sessionId);
    
    if (session.createdBy.toString() !== mentorId.toString()) {
      throw ApiError.forbidden('You do not have permission to mark attendance for this session');
    }
    
    const results = [];
    for (const attendee of attendees) {
      const updatedSession = await sessionRepository.markAttendance(
        sessionId, 
        attendee.studentId, 
        attendee.attended
      );
      results.push(updatedSession);
    }
    
    return results;
  }

  /**
   * Add recording to session
   */
  async addRecording(sessionId, mentorId, recordings) {
    const session = await sessionRepository.findById(sessionId);
    
    if (session.createdBy.toString() !== mentorId.toString()) {
      throw ApiError.forbidden('You do not have permission to add recordings');
    }
    
    session.recordings.push(...recordings);
    await session.save();
    
    return session;
  }

  /**
   * Get session statistics
   */
  async getSessionStats(mentorId = null) {
    const stats = await sessionRepository.getStats(mentorId);
    return stats;
  }

  /**
   * Process session reminders
   * Called by cron job
   */
  async processReminders() {
    const reminders = [
      { hours: 24, field: 'sent24h' },
      { hours: 1, field: 'sent1h' },
      { hours: 0.25, field: 'sent15min' } // 15 minutes
    ];
    
    for (const reminder of reminders) {
      const sessions = await sessionRepository.findSessionsForReminders(reminder.hours);
      
      for (const session of sessions) {
        // Send reminders to all booked students
        for (const attendee of session.attendees) {
          // TODO: Send email/push notification
          console.log(`Reminder: Session ${session.title} starts in ${reminder.hours} hours`);
        }
        
        // Mark reminder as sent
        await sessionRepository.markReminderSent(session._id, reminder.hours);
      }
    }
  }
}

export default new SessionService();