
import { io } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') ||
  'http://localhost:8000';

let socket = null;

// Connect authenticated user
export function connectSocket() {
  if (socket?.connected) {
    return socket;
  }

  if (!socket) {
    socket = io(SOCKET_URL, {
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });
  }

  if (!socket.active) {
    socket.connect();
  }

  return socket;
}

// Get existing socket instance
export function getSocket() {
  return socket;
}

// Disconnect socket on logout
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
