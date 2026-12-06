
import express from 'express';
import OpenAI from 'openai';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// OpenRouter AI client
const getAIClient = () => {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL
  });
};

// Rate limiter: default 5 requests per minute
const summaryLimiter = rateLimit({
  windowMs: Number(process.env.AI_SUMMARY_WINDOW_MS || 60000),
  limit: Number(process.env.AI_SUMMARY_MAX_REQUESTS || 5),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many summary requests. Please try again later.'
  }
});

// Extract text from different response formats
function extractSummary(content) {
  if (typeof content === 'string') {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map(item => {
        if (typeof item === 'string') return item;
        if (item?.text) return item.text;
        return '';
      })
      .filter(Boolean)
      .join('\n')
      .trim();
  }

  if (content && typeof content === 'object') {
    if (typeof content.text === 'string') {
      return content.text.trim();
    }

    if (typeof content.content === 'string') {
      return content.content.trim();
    }
  }

  return '';
}

// Authentication required
router.use(protect);

// AI Task Auto-Summarizer
router.post('/summarize', summaryLimiter, async (req, res) => {
  try {
    const { title, description = '' } = req.body;

    // Validate task details
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 80 ||
      typeof description !== 'string' ||
      description.length > 300
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid task title and description.'
      });
    }

    // Check OpenRouter configuration
    if (
      !process.env.OPENAI_API_KEY ||
      !process.env.OPENAI_BASE_URL
    ) {
      return res.status(503).json({
        success: false,
        message: 'OpenRouter AI service is not configured.'
      });
    }

    const client = getAIClient();

    // Request AI summary
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'openai/gpt-4o-mini',

      messages: [
        {
          role: 'system',
          content:
            'You are a project management assistant. Do not explain your reasoning. Return only a concise task summary in 2 to 3 sentences. Mention the main objective and important work.'
        },
        {
          role: 'user',
          content:
            `Task title: ${title.trim()}\n` +
            `Task description: ${description.trim() || 'No description provided.'}`
        }
      ],

      max_tokens: 800,
      temperature: 0.4,
      stream: false
    });

    const choice = completion.choices?.[0];

    const summary = extractSummary(
      choice?.message?.content
    );

    // Diagnostic information (never log API keys)
    console.log('AI summary response:', {
      model: completion.model,
      finishReason: choice?.finish_reason,
      contentType: typeof choice?.message?.content,
      usage: completion.usage
    });

    if (!summary) {
      return res.status(502).json({
        success: false,
        message:
          'OpenRouter returned no summary text. Please check the selected model and backend terminal.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'AI summary generated successfully.',
      data: {
        summary
      }
    });

  } catch (error) {
    console.error('OpenRouter AI error:', {
      message: error.message,
      status: error.status,
      code: error.code
    });

    return res.status(502).json({
      success: false,
      message:
        'Unable to generate summary. Please check your OpenRouter configuration.'
    });
  }
});

export default router;
