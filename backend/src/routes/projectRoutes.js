const express = require('express');
const projectController = require('../controllers/projectController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');
const { validate, createProjectSchema } = require('../middlewares/validate');

const router = express.Router();

// Route: Get all active projects (Protected, open to all team members)
router.get('/', protect, projectController.getProjects);

// Route: Create a new project (Manager only)
router.post('/', protect, restrictTo('manager'), validate(createProjectSchema), projectController.createProject);

// Route: Get individual project details (Protected)
router.get('/:id', protect, projectController.getProjectById);

// Route: Update an existing project (Manager only)
router.patch('/:id', protect, restrictTo('manager'), projectController.updateProject);

// Route: Delete an existing project (Manager only)
router.delete('/:id', protect, restrictTo('manager'), projectController.deleteProject);

module.exports = router;
