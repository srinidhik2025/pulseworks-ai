
import { createServer } from 'http';
import { Server } from 'socket.io';

import connectDB from './config/db.js';
import { getClientOrigins } from './config/clientOrigins.js';
import app from './app.js';

// Socket authentication and handlers
import socketAuth from './middleware/socketAuth.js';
import registerSocketHandlers from './socket/socketHandlers.js';

const PORT = process.env.PORT || 8000;
const clientOrigins = getClientOrigins();

// Create HTTP server
const httpServer = createServer(app);

// Create Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: clientOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS']
  }
});

// Make Socket.IO available to API routes
app.set('io', io);

// Socket authentication
io.use(socketAuth);

// Register socket event handlers
registerSocketHandlers(io);

// Start server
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
