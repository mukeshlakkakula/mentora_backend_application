// src/modules/sessions/session.repository.js
import Session from './session.model.js';
import ApiError from '../../utils/apiError.js';
import { SESSION_STATUS } from '../../constants/index.js';

class SessionRepository {
  /**
   * Create a new session
   */
  async create(sessionData) {
    try {
      const session = await Session.create(sessionData);
      return session;
    } catch (error) {
      if (error.name === 'ValidationError') {
        throw ApiError.badRequest(error.message);
      }
      throw error;
    }
  }

  /**
   * Find session by ID
   */
  async findById(id, includeInactive = false) {
    const query = Session.findById(id);
    
    if (!includeInactive) {
      query.where('isActive').equals(true);
    }
    
    const session = await query
      .populate('lessonId', 'title description mentorId')
      .populate('attendees.studentId', 'name')
      .populate('createdBy', 'profile.name');
    
    if (!session) {
      throw ApiError.notFound('Session not found');
    }
    
    return session;
  }

  /**
   * Find sessions by lesson
   */
  async findByLesson(lessonId, options = {}) {
    const { page = 1, limit = 10, status, upcoming = false } = options;
    const skip = (page - 1) * limit;
    
    const query = { lessonId, isActive: true };
    
    if (status) {
      query.status = status;
    }
    
    if (upcoming) {
      query.date = { $gte: new Date() };
      query.status = SESSION_STATUS.SCHEDULED;
    }
    
    const [sessions, total] = await Promise.all([
      Session.find(query)
        .skip(skip)
        .limit(limit)
        .sort({ date: 1, startTime: 1 })
        .populate('attendees.studentId', 'name'),
      Session.countDocuments(query)
    ]);
    
    return {
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Find sessions by mentor
   */
  async findByMentor(mentorId, options = {}) {
    const { page = 1, limit = 10, status, startDate, endDate } = options;
    const skip = (page - 1) * limit;
    
    const query = { 
      createdBy: mentorId,
      isActive: true 
    };
    
    if (status) {
      query.status = status;
    }
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    const [sessions, total] = await Promise.all([
      Session.find(query)
        .skip(skip)
        .limit(limit)
        .sort({ date: -1, createdAt: -1 })
        .populate('lessonId', 'title')
        .populate('attendees.studentId', 'name'),
      Session.countDocuments(query)
    ]);
    
    return {
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Find upcoming sessions
   */
  async findUpcoming(limit = 10) {
    const sessions = await Session.findUpcoming(limit);
    return sessions;
  }

  /**
   * Update session
   */
  async update(id, updateData, mentorId) {
    const session = await Session.findOne({ _id: id, createdBy: mentorId });
    
    if (!session) {
      throw ApiError.notFound('Session not found or you do not have permission');
    }
    
    // Don't allow updating certain fields
    delete updateData._id;
    delete updateData.lessonId;
    delete updateData.createdBy;
    delete updateData.bookedCount;
    delete updateData.attendees;
    
    Object.assign(session, updateData);
    await session.save();
    
    return session;
  }

  /**
   * Delete session
   */
  async delete(id, mentorId) {
    const session = await Session.findOne({ _id: id, createdBy: mentorId });
    
    if (!session) {
      throw ApiError.notFound('Session not found or you do not have permission');
    }
    
    // Check if there are any bookings
    if (session.bookedCount > 0) {
      throw ApiError.conflict('Cannot delete session with existing bookings');
    }
    
    await session.deleteOne();
    return session;
  }

  /**
   * Cancel session (soft delete)
   */
  async cancel(id, mentorId, reason) {
    const session = await Session.findOne({ _id: id, createdBy: mentorId });
    
    if (!session) {
      throw ApiError.notFound('Session not found or you do not have permission');
    }
    
    session.status = SESSION_STATUS.CANCELLED;
    session.isActive = false;
    await session.save();
    
    return session;
  }

  /**
   * Register student for session
   */
  async registerStudent(sessionId, studentId, bookingId) {
    const session = await Session.findById(sessionId);
    
    if (!session) {
      throw ApiError.notFound('Session not found');
    }
    
    if (session.isFull) {
      throw ApiError.conflict('Session is full');
    }
    
    await session.registerStudent(studentId, bookingId);
    return session;
  }

  /**
   * Mark attendance
   */
  async markAttendance(sessionId, studentId, attended) {
    const session = await Session.findById(sessionId);
    
    if (!session) {
      throw ApiError.notFound('Session not found');
    }
    
    await session.markAttendance(studentId, attended);
    return session;
  }

  /**
   * Get session statistics
   */
  async getStats(mentorId = null) {
    const match = mentorId ? { createdBy: mentorId } : {};
    
    const stats = await Session.aggregate([
      { $match: { ...match, isActive: true } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalStudents: { $sum: '$bookedCount' },
          avgAttendance: { $avg: '$bookedCount' }
        }
      }
    ]);
    
    const upcoming = await Session.countDocuments({
      ...match,
      date: { $gte: new Date() },
      status: SESSION_STATUS.SCHEDULED
    });
    
    return {
      byStatus: stats,
      upcoming
    };
  }

  /**
   * Find sessions needing reminders
   */
  async findSessionsForReminders(hoursBefore) {
    const reminderDate = new Date();
    reminderDate.setHours(reminderDate.getHours() + hoursBefore);
    
    const startOfHour = new Date(reminderDate);
    startOfHour.setMinutes(0, 0, 0);
    
    const endOfHour = new Date(reminderDate);
    endOfHour.setMinutes(59, 59, 999);
    
    const reminderField = hoursBefore === 24 ? 'reminders.sent24h' :
                         hoursBefore === 1 ? 'reminders.sent1h' :
                         'reminders.sent15min';
    
    return Session.find({
      date: { $gte: startOfHour, $lte: endOfHour },
      status: SESSION_STATUS.SCHEDULED,
      [reminderField]: false,
      bookedCount: { $gt: 0 }
    }).populate({
      path: 'attendees.studentId',
      populate: { path: 'parentId' }
    });
  }

  /**
   * Mark reminder as sent
   */
  async markReminderSent(sessionId, hoursBefore) {
    const update = hoursBefore === 24 ? { 'reminders.sent24h': true } :
                   hoursBefore === 1 ? { 'reminders.sent1h': true } :
                   { 'reminders.sent15min': true };
    
    await Session.findByIdAndUpdate(sessionId, update);
  }
}

export default new SessionRepository();