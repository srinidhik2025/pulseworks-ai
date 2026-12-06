
import express from 'express';
import ChatMessage from '../models/ChatMessage.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All chat history APIs require authentication
router.use(protect);

// GET: Retrieve previous workspace chat messages
router.get('/history', async (req, res) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10);

    const limit = Number.isNaN(requestedLimit)
      ? 50
      : Math.min(Math.max(requestedLimit, 1), 100);

    const messages = await ChatMessage.find({
      room: 'workspace'
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('_id sender senderName message room createdAt')
      .lean();

    // Display messages in chronological order
    messages.reverse();

    return res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    console.error('Chat history error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve chat history.'
    });
  }
});

export default router;
