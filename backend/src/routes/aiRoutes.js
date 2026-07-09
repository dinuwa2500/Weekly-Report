const express = require('express');
const aiController = require('../controllers/aiController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

// Apply protect middleware and restrict to managers only
router.use(protect);
router.use(restrictTo('manager'));

// Route: Post chat message to the PM assistant
router.post('/chat', aiController.chatWithAssistant);

module.exports = router;
