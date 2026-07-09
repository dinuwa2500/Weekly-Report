const express = require('express');
const authController = require('../controllers/authController');
const {
  validate,
  createUserSchema,
  loginUserSchema,
} = require('../middlewares/validate');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

// Route: User Registration (With Schema Validation)
router.post('/register', validate(createUserSchema), authController.register);

// Route: User Login (With Schema Validation)
router.post('/login', validate(loginUserSchema), authController.login);

// Route: User Logout
router.post('/logout', authController.logout);

// Route: Get Auth User Details
router.get('/me', protect, authController.getMe);

// Route: List all users (Manager only)
router.get('/users', protect, restrictTo('manager'), authController.getUsers);

// Route: List all team members lookup (Any authenticated user)
router.get('/team-members', protect, authController.getTeamMembers);

module.exports = router;
