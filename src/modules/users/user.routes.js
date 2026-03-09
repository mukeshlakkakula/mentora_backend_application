// src/modules/users/user.routes.js
import express from 'express';
import userController from './user.controller.js';
import { protect, authorize } from '../../middleware/auth.middleware.js';

const router = express.Router();

// All user routes require authentication
router.use(protect);

// Routes accessible by authenticated users
router.get('/profile', userController.getProfile);
router.patch('/profile', userController.updateProfile);

// Admin only routes (mentors have admin-like privileges in this context)
router.use(authorize('mentor'));

router.get('/', userController.getAllUsers);
router.get('/stats', userController.getUserStats);
router.get('/:id', userController.getUserById);
router.patch('/:id/deactivate', userController.deactivateUser);
router.delete('/:id', userController.deleteUser);

export default router;