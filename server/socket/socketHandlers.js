
import ChatMessage from '../models/ChatMessage.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

const WORKSPACE_ROOM = 'workspace';

// ========================================
// CREATE CHAT NOTIFICATIONS
// ========================================

const createChatNotifications = async (user, message, io) => {
  try {
    // Find all users except the message sender
    const recipients = await User.find({
      _id: { $ne: user.id }
    }).select('_id').lean();

    if (recipients.length === 0) {
      return;
    }

    const notificationDocuments = recipients.map(recipient => ({
      recipient: recipient._id,
      sender: user.id,
      type: 'chat_message',
      title: 'New Chat Message',
      message: `${user.name}: ${message}`.slice(0, 300),
      isRead: false
    }));

    // Save notifications in MongoDB
    const savedNotifications = await Notification.insertMany(
      notificationDocuments
    );

    console.log(
      'Chat notifications saved:',
      savedNotifications.length
    );

    // Send notification to each user's private room
    savedNotifications.forEach(notification => {
      const notificationData = {
        _id: notification._id.toString(),
        sender: user.id,
        senderName: user.name,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        entityId: null,
        isRead: notification.isRead,
        createdAt: notification.createdAt
      };

      io.to(`user:${notification.recipient.toString()}`).emit(
        'notification:new',
        notificationData
      );
    });

  } catch (error) {
    // Chat must continue even if notification creation fails
    console.error(
      'Chat notification error:',
      error.message
    );
  }
};

// ========================================
// REGISTER SOCKET HANDLERS
// ========================================

const registerSocketHandlers = io => {
  io.on('connection', socket => {
    const user = socket.user;

    // Join workspace and personal notification room
    socket.join(WORKSPACE_ROOM);
    socket.join(`user:${user.id}`);

    console.log(
      `${user.name} joined the workspace`
    );

    // Receive workspace chat messages
    socket.on('chat:send', async (payload, acknowledge) => {
      const reply =
        typeof acknowledge === 'function'
          ? acknowledge
          : () => {};

      try {
        const message =
          typeof payload?.message === 'string'
            ? payload.message.trim()
            : '';

        // Validate message
        if (!message) {
          return reply({
            success: false,
            message: 'Message cannot be empty.'
          });
        }

        if (message.length > 1000) {
          return reply({
            success: false,
            message: 'Message cannot exceed 1000 characters.'
          });
        }

        // Rate limit: 10 messages per 10 seconds
        const now = Date.now();

        const recentMessages = (
          socket.data.messageTimestamps || []
        ).filter(timestamp => now - timestamp < 10000);

        if (recentMessages.length >= 10) {
          socket.data.messageTimestamps = recentMessages;

          return reply({
            success: false,
            message: 'Too many messages. Please wait.'
          });
        }

        recentMessages.push(now);
        socket.data.messageTimestamps = recentMessages;

        // Save authenticated sender's message
        const savedMessage = await ChatMessage.create({
          sender: user.id,
          senderName: user.name,
          message,
          room: WORKSPACE_ROOM
        });

        const messageData = {
          _id: savedMessage._id.toString(),
          sender: user.id,
          senderName: user.name,
          message: savedMessage.message,
          room: WORKSPACE_ROOM,
          createdAt: savedMessage.createdAt
        };

        // Broadcast to other workspace members
        socket.to(WORKSPACE_ROOM).emit(
          'chat:new-message',
          messageData
        );

        // Create and deliver notifications
        await createChatNotifications(
          user,
          savedMessage.message,
          io
        );

        // Confirm to sender
        reply({
          success: true,
          data: messageData
        });

      } catch (error) {
        console.error(
          'Chat message error:',
          error.message
        );

        reply({
          success: false,
          message: 'Unable to send message.'
        });
      }
    });

    // Disconnect event
    socket.on('disconnect', () => {
      console.log(
        `${user.name} left the workspace`
      );
    });
  });
};

export default registerSocketHandlers;
