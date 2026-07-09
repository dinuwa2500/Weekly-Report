const express = require('express');
const reportController = require('../controllers/reportController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');
const { validate, createReportSchema } = require('../middlewares/validate');

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

// Pre-fill user ID for validation if role is team_member
const prepReportUser = (req, res, next) => {
  if (req.user && req.user.role === 'team_member') {
    req.body.user = req.user._id.toString();
  }
  next();
};

// Route: Create a weekly report
router.post('/', prepReportUser, validate(createReportSchema), reportController.createReport);

// Route: Get dashboard metrics (Manager only)
router.get('/dashboard-metrics', restrictTo('manager'), reportController.getDashboardMetrics);

// Route: Get team reports summary list (Manager only)
router.get('/team-summary', restrictTo('manager'), reportController.getTeamSummary);

// Route: Get weekly report history
router.get('/', reportController.getReports);

// Route: Get details of a single report
router.get('/:id', reportController.getReportById);

// Route: Update an existing report
router.patch('/:id', reportController.updateReport);

module.exports = router;
