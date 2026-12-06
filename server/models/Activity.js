
import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    action: {
      type: String,
      enum: [
        'task_created',
        'task_updated',
        'task_deleted'
      ],
      required: true
    },

    entityType: {
      type: String,
      default: 'Task'
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    entityTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

activitySchema.index({ createdAt: -1 });

activitySchema.index({ actor: 1, createdAt: -1 });

const Activity = mongoose.model(
  'Activity',
  activitySchema
);

export default Activity;
