
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import { createServer } from 'http';
import { Server } from 'socket.io';

import connectDB from './config/db.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

// Socket authentication and handlers
import socketAuth from './middleware/socketAuth.js';
import registerSocketHandlers from './socket/socketHandlers.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 8000;

const CLIENT_URL =
  process.env.CLIENT_URL || 'http://localhost:5173';

// Socket.IO configuration
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']
  }
});

// Make Socket.IO available inside Express routes
app.set('io', io);

// Middleware
app.use(helmet());

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Socket authentication
io.use(socketAuth);

// Register Socket.IO event handlers
registerSocketHandlers(io);

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PulseWorks Backend is running',
    socket: 'Socket.IO enabled'
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// AI routes
app.use('/api/ai', aiRoutes);

// Task routes
app.use('/api/tasks', taskRoutes);

// User routes
app.use('/api/users', userRoutes);

// Workspace chat routes
app.use('/api/chat', chatRoutes);

// Workspace activity routes
app.use('/api/activities', activityRoutes);

// Workspace notification routes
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

  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error.'
  });
});

// Start server after MongoDB connection
const startServer = async () => {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log(
        `PulseWorks Backend running at http://localhost:${PORT}`
      );

      console.log('Socket.IO server initialized');
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();
