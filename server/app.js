
import 'dotenv/config';

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { getClientOrigins } from './config/clientOrigins.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const clientOrigins = getClientOrigins();
const app = express();

// Security middleware
app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || clientOrigins.includes(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS']
  })
);

app.use((req, res, next) => {
  const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  const origin = req.get('origin');

  if (isStateChanging && origin && !clientOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      message: 'Request origin is not allowed.'
    });
  }

  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PulseWorks Backend is running',
    socket: 'Socket.IO enabled'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/notifications', notificationRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found.'
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error.message);

  if (res.headersSent) {
    return next(error);
  }

  const status =
    error.code === 'LIMIT_FILE_SIZE' ? 413 : error.status || 500;
  const message =
    error.code === 'LIMIT_FILE_SIZE'
      ? 'Attachment size must not exceed 5 MB.'
      : error.message || 'Internal server error.';

  res.status(status).json({
    success: false,
    message
  });
});

export default app;
