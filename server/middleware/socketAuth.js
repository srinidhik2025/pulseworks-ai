
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const socketAuth = async (socket, next) => {
  try {
    // Read cookies from the Socket.IO handshake
    const cookieHeader = socket.handshake.headers.cookie || '';

    const tokenCookie = cookieHeader
      .split(';')
      .map(cookie => cookie.trim())
      .find(cookie => cookie.startsWith('pw_token='));

    if (!tokenCookie) {
      return next(
        new Error('Authentication required. Please log in.')
      );
    }

    const token = decodeURIComponent(
      tokenCookie.substring('pw_token='.length)
    );

    if (!process.env.JWT_SECRET) {
      return next(
        new Error('Authentication configuration error.')
      );
    }

    // Verify JWT token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Fetch authenticated user from MongoDB
    const user = await User.findById(decoded.id).select(
      '_id name email role'
    );

    if (!user) {
      return next(
        new Error('User account no longer exists.')
      );
    }

    // Attach trusted user information to socket
    socket.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();

  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'URIError'
    ) {
      return next(
        new Error('Invalid or expired session. Please log in again.')
      );
    }

    console.error(
      'Socket authentication error:',
      error.message
    );

    next(new Error('Socket authentication failed.'));
  }
};

export default socketAuth;
