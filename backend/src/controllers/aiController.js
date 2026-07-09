const Report = require('../models/Report');
const aiService = require('../services/aiService');

/**
 * POST /api/ai/chat
 * Manager only: Chat with the project assistant regarding team activity context.
 */
exports.chatWithAssistant = async (req, res, next) => {
  try {
    const { message, weekStartDate, weekEndDate } = req.body;

    if (!message) {
      const error = new Error('Chat message content is required.');
      error.statusCode = 400;
      return next(error);
    }

    const query = {};
    if (weekStartDate || weekEndDate) {
      query.weekStartDate = {};
      if (weekStartDate) {
        query.weekStartDate.$gte = new Date(weekStartDate);
      }
      if (weekEndDate) {
        query.weekStartDate.$lte = new Date(weekEndDate);
      }
    }

    // Load reports details inside the filtered date window
    const reports = await Report.find(query)
      .populate('project')
      .populate('user', 'name role');

    // Run context compilation and prompt mapping
    const reply = await aiService.generateChatResponse(message, reports);

    res.status(200).json({
      status: 'success',
      data: {
        reply,
      },
    });
  } catch (error) {
    next(error);
  }
};
