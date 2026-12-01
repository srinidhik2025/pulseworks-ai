
import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: 3,
      maxlength: 80
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ''
    },

    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
      required: true
    },

    status: {
      type: String,
      enum: ['To do', 'In progress', 'Review', 'Done'],
      default: 'To do',
      required: true
    },

    dueDate: {
      type: Date,
      required: [true, 'Due date is required']
    },

    assignee: {
      type: String,
      required: [true, 'Assignee is required'],
      trim: true,
      minlength: 2,
      maxlength: 30
    },

    tag: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      minlength: 2,
      maxlength: 24
    },

    attachments: [
      {
        url: {
          type: String,
          required: true
        },
        publicId: {
          type: String,
          required: true
        },
        originalName: {
          type: String,
          default: ''
        },
        mimeType: {
          type: String,
          default: ''
        },
        size: {
          type: Number,
          default: 0
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

const Task = mongoose.model('Task', taskSchema);

export default Task;
