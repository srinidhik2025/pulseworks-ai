
import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    room: {
      type: String,
      default: 'workspace',
      immutable: true
    }
  },
  {
    timestamps: true
  }
);

chatMessageSchema.index({ room: 1, createdAt: -1 });

const ChatMessage = mongoose.model(
  'ChatMessage',
  chatMessageSchema
);

export default ChatMessage;
