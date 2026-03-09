// src/modules/students/student.routes.js
import express from 'express';
import studentController from './student.controller.js';
import { protect, authorize } from '../../middleware/auth.middleware.js';
import validate from '../../middleware/validation.middleware.js';
import {
  createStudentSchema,
  updateStudentSchema,
  studentQuerySchema,
  studentIdSchema
} from './student.validation.js';

const router = express.Router();


// Debug middleware to log route access
router.use((req, res, next) => {
  console.log(`Student route accessed: ${req.method} ${req.path}`);
  console.log('User:', req.user ? `${req.user.email} (${req.user.role})` : 'No user');
  next();
});
// All student routes require authentication and parent role
router.use(protect);
router.use(authorize('parent'));

// Student statistics
router.get('/stats', studentController.getStudentStats);

// Bulk operations (for testing)
router.post('/bulk', studentController.bulkCreateStudents);

// Student routes with ID parameter
router.param('id', (req, res, next, id) => {
  req.studentId = id;
  next();
});

// Student CRUD routes
router.route('/')
  .get(validate(studentQuerySchema, 'query'), studentController.getMyStudents)
  .post(validate(createStudentSchema), studentController.createStudent);

router.route('/:id')
  .get(validate(studentIdSchema, 'params'), studentController.getStudentById)
  .patch(
    validate(studentIdSchema, 'params'),
    validate(updateStudentSchema),
    studentController.updateStudent
  )
  .delete(validate(studentIdSchema, 'params'), studentController.deleteStudent);

// Reactivate student
router.post('/:id/reactivate', 
  validate(studentIdSchema, 'params'),
  studentController.reactivateStudent
);

export default router;