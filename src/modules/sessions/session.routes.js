// src/modules/sessions/session.routes.js
import express from 'express';
import sessionController from './session.controller.js';
import { protect, authorize, optionalAuth } from '../../middleware/auth.middleware.js';
import validate from '../../middleware/validation.middleware.js';
import {
  createSessionSchema,
  updateSessionSchema,
  sessionQuerySchema,
  attendanceSchema,
  bulkAttendanceSchema,
  addRecordingSchema,
  sessionIdSchema
} from './session.validation.js';

const router = express.Router();

// Public routes
router.get('/upcoming', sessionController.getUpcomingSessions);

// Protected mentor routes
router.use(protect);

// Mentor only routes
router.use(authorize('mentor'));

router.route('/')
  .post(
    validate(createSessionSchema),
    sessionController.createSession
  );

router.get('/mentor', 
  validate(sessionQuerySchema, 'query'),
  sessionController.getMentorSessions
);

router.get('/stats', sessionController.getSessionStats);

router.get('/lesson/:lessonId',
  validate(sessionQuerySchema, 'query'),
  sessionController.getLessonSessions
);

router.route('/:id')
  .get(
    validate(sessionIdSchema, 'params'),
    sessionController.getSessionById
  )
  .patch(
    validate(sessionIdSchema, 'params'),
    validate(updateSessionSchema),
    sessionController.updateSession
  )
  .delete(
    validate(sessionIdSchema, 'params'),
    sessionController.deleteSession
  );

router.post('/:id/cancel',
  validate(sessionIdSchema, 'params'),
  sessionController.cancelSession
);

router.post('/:id/attendance',
  validate(sessionIdSchema, 'params'),
  validate(attendanceSchema),
  sessionController.markAttendance
);

router.post('/:id/attendance/bulk',
  validate(sessionIdSchema, 'params'),
  validate(bulkAttendanceSchema),
  sessionController.bulkMarkAttendance
);

router.post('/:id/recordings',
  validate(sessionIdSchema, 'params'),
  validate(addRecordingSchema),
  sessionController.addRecording
);

export default router;