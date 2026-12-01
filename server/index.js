
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';

import connectDB from './config/db.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';

dotenv.config();

const app = express();

const PORT = process.env.PORT || 8000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Security headers
app.use(helmet());

// CORS restriction
app.use(cors({
  origin: CLIENT_URL,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// JSON body parser
app.use(express.json({ limit: '10kb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PulseWorks API is running!'
  });
});

// Task CRUD and attachment upload API
app.use('/api/tasks', taskRoutes);

// User CRUD API
app.use('/api/users', userRoutes);

// 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);

  // Image size exceeds 5 MB
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Image size must not exceed 5 MB'
    });
  }

  // Multiple files not allowed
  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      success: false,
      message: 'Only one image can be uploaded at a time'
    });
  }

  // Invalid image format
  if (err.message?.includes('Only JPG, PNG and WEBP')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  // MongoDB validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.values(err.errors).map(
        error => error.message
      )
    });
  }

  // Invalid MongoDB data format
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid data format'
    });
  }

  // Duplicate value error
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate value already exists'
    });
  }

  // General server error
  res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : 'Internal Server Error'
  });
});

// Start server after database connection
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `PulseWorks Backend running at http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error('Backend startup failed:', error.message);
    process.exit(1);
  }
};

startServer();
