// src/modules/lessons/lesson.routes.js
import express from 'express';
import lessonController from './lesson.controller.js';
import { protect, authorize, optionalAuth } from '../../middleware/auth.middleware.js';
import validate from '../../middleware/validation.middleware.js';
import {
  createLessonSchema,
  updateLessonSchema,
  lessonQuerySchema,
  publishedLessonQuerySchema,
  lessonIdSchema,
  publishLessonSchema
} from './lesson.validation.js';

const router = express.Router();

// Public routes (no auth required)
router.get('/published', 
  validate(publishedLessonQuerySchema, 'query'), 
  lessonController.getPublishedLessons
);

router.get('/categories', lessonController.getCategories);

router.get('/:id/public', 
  validate(lessonIdSchema, 'params'), 
  lessonController.getPublicLesson
);

// Protected mentor routes
router.use(protect);

// Mentor only routes
router.use(authorize('mentor'));

router.route('/')
  .get(
    validate(lessonQuerySchema, 'query'),
    lessonController.getMentorLessons
  )
  .post(
    validate(createLessonSchema),
    lessonController.createLesson
  );

router.route('/:id')
  .get(
    validate(lessonIdSchema, 'params'),
    lessonController.getLessonById
  )
  .patch(
    validate(lessonIdSchema, 'params'),
    validate(updateLessonSchema),
    lessonController.updateLesson
  )
  .delete(
    validate(lessonIdSchema, 'params'),
    lessonController.deleteLesson
  );

router.post('/:id/publish',
  validate(lessonIdSchema, 'params'),
  lessonController.publishLesson
);

router.post('/:id/archive',
  validate(lessonIdSchema, 'params'),
  lessonController.archiveLesson
);

export default router;