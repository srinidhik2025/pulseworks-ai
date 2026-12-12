
import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';

import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import DocumentChunk from '../models/DocumentChunk.js';

import sanitizeInput from '../middleware/sanitizeInput.js';
import upload from '../middleware/upload.js';
import cloudinary from '../config/cloudinary.js';
import {
  answerAttachmentQuestion,
  chunkText,
  embedDocumentChunks,
  extractDocumentText
} from '../services/documentQa.js';

import {
  protect,
  authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

const questionLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many document questions. Please try again later.'
  }
});

router.use(sanitizeInput);
router.use(protect);

// Allowed task fields
const allowedFields = [
  'title',
  'description',
  'priority',
  'status',
  'dueDate',
  'assignee',
  'tag'
];

const getAllowedFields = (body = {}) => {
  const cleanData = {};

  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) {
      cleanData[field] = body[field];
    }
  }

  return cleanData;
};

// ========================================
// RECORD WORKSPACE ACTIVITY
// ========================================

const recordActivity = async (req, action, task) => {
  try {
    const activity = await Activity.create({
      actor: req.user.id,
      action,
      entityType: 'Task',
      entityId: task._id,
      entityTitle: task.title,
      description: `${req.user.name} ${
        action === 'task_created'
          ? 'created'
          : action === 'task_updated'
            ? 'updated'
            : 'deleted'
      } the task "${task.title}"`
    });

    const activityData = {
      _id: activity._id.toString(),
      actor: req.user.id,
      actorName: req.user.name,
      action: activity.action,
      entityType: activity.entityType,
      entityId: activity.entityId?.toString() || null,
      entityTitle: activity.entityTitle,
      description: activity.description,
      createdAt: activity.createdAt
    };

    const io = req.app.get('io');

    if (io) {
      io.to('workspace').emit('activity:new', activityData);
    }
  } catch (error) {
    console.error('Activity tracking error:', error.message);
  }
};

// ========================================
// CREATE WORKSPACE NOTIFICATIONS
// ========================================

const createTaskNotifications = async (req, action, task) => {
  try {
    const io = req.app.get('io');

    // Find all workspace users except the person
    // who performed the task operation.
    const recipients = await User.find({
      _id: { $ne: req.user.id }
    }).select('_id').lean();

    console.log('Logged-in user:', req.user.id);
    console.log('Other users found:', recipients.length);

    if (recipients.length === 0) {
      return;
    }

    const notificationDetails = {
      task_created: {
        title: 'New Task Created',
        message: `${req.user.name} created the task "${task.title}"`
      },
      task_updated: {
        title: 'Task Updated',
        message: `${req.user.name} updated the task "${task.title}"`
      },
      task_deleted: {
        title: 'Task Deleted',
        message: `${req.user.name} deleted the task "${task.title}"`
      }
    };

    const details = notificationDetails[action];

    if (!details) return;

    const notificationDocuments = recipients.map(recipient => ({
      recipient: recipient._id,
      sender: req.user.id,
      type: action,
      title: details.title,
      message: details.message,
      entityId: task._id,
      isRead: false
    }));

   

    // Save notifications in MongoDB
    const savedNotifications = await Notification.insertMany(
      notificationDocuments
    );

     console.log('Notifications saved:', savedNotifications.length);

    // Send notification to each user's private socket room
    if (io) {
      savedNotifications.forEach(notification => {
        const recipientId = notification.recipient.toString();

        const notificationData = {
          _id: notification._id.toString(),
          sender: req.user.id,
          senderName: req.user.name,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          entityId: notification.entityId?.toString() || null,
          isRead: notification.isRead,
          createdAt: notification.createdAt
        };

        io.to(`user:${recipientId}`).emit(
          'notification:new',
          notificationData
        );
      });
    }
  } catch (error) {
    // Notification failure must not fail a successful task operation.
    console.error('Task notification error:', error.message);
  }
};

// ========================================
// CREATE TASK
// POST /api/tasks
// Admin and Member
// ========================================

router.post('/', async (req, res, next) => {
  try {
    const taskData = getAllowedFields(req.body);

    const task = await Task.create(taskData);

    await recordActivity(req, 'task_created', task);

    await createTaskNotifications(
      req,
      'task_created',
      task
    );

    return res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// READ ALL TASKS
// GET /api/tasks
// ========================================

router.get('/', async (req, res, next) => {
  try {
    const tasks = await Task.find().sort({
      createdAt: -1
    });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// READ SINGLE TASK
// GET /api/tasks/:id
// ========================================

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID'
      });
    }

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// UPDATE TASK
// PATCH /api/tasks/:id
// ========================================

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID'
      });
    }

    const updateData = getAllowedFields(req.body);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid task fields provided'
      });
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    await recordActivity(req, 'task_updated', task);

    await createTaskNotifications(
      req,
      'task_updated',
      task
    );

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// UPLOAD TASK ATTACHMENT
// POST /api/tasks/:id/attachments
// ========================================

router.post(
  '/:id/attachments',
  upload.single('attachment'),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid task ID'
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please select a supported attachment.'
        });
      }

      const task = await Task.findById(req.params.id);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found'
        });
      }

      const isDocument = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ].includes(req.file.mimetype);

      const chunks = isDocument
        ? chunkText(await extractDocumentText(req.file))
        : [];
      const resourceType = isDocument ? 'raw' : 'image';

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'pulseworks/task-attachments',
            resource_type: resourceType
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        stream.end(req.file.buffer);
      });

      let attachment;

      try {
        task.attachments.push({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size
        });
        attachment = task.attachments[task.attachments.length - 1];

        if (isDocument) {
          const embeddings = await embedDocumentChunks(chunks);
          await DocumentChunk.insertMany(
            chunks.map((text, index) => ({
              taskId: task._id,
              attachmentId: attachment._id,
              fileName: req.file.originalname,
              chunkIndex: index,
              text,
              embedding: embeddings[index]
            }))
          );
        }

        await task.save();
      } catch (error) {
        try {
          if (attachment && isDocument) {
            await DocumentChunk.deleteMany({
              taskId: task._id,
              attachmentId: attachment._id
            });
          }

          if (attachment) {
            task.attachments.id(attachment._id)?.deleteOne();
            await task.save();
          }

          await cloudinary.uploader.destroy(result.public_id, {
            resource_type: resourceType
          });
        } catch (cleanupError) {
          console.error('Attachment upload rollback failed:', cleanupError.message);
        }

        throw error;
      }

      return res.status(201).json({
        success: true,
        message: 'Attachment uploaded successfully',
        data: attachment.toObject()
      });
    } catch (error) {
      next(error);
    }
  }
);

// ========================================
// ASK QUESTIONS ABOUT A TASK DOCUMENT
// POST /api/tasks/:id/attachments/:attachmentId/questions
// ========================================

router.post(
  '/:id/attachments/:attachmentId/questions',
  questionLimiter,
  async (req, res, next) => {
    try {
      if (
        !mongoose.isValidObjectId(req.params.id) ||
        !mongoose.isValidObjectId(req.params.attachmentId)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid task or attachment ID.'
        });
      }

      const question =
        typeof req.body?.question === 'string'
          ? req.body.question.trim()
          : '';

      if (!question || question.length > 1000) {
        return res.status(400).json({
          success: false,
          message: 'Enter a question of 1 to 1000 characters.'
        });
      }

      const task = await Task.findById(req.params.id);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found.'
        });
      }

      const attachment = task.attachments.id(req.params.attachmentId);

      if (!attachment) {
        return res.status(404).json({
          success: false,
          message: 'Attachment not found.'
        });
      }

      if (
        ![
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain'
        ].includes(attachment.mimeType)
      ) {
        return res.status(415).json({
          success: false,
          message: 'Questions are supported for PDF, DOCX and TXT attachments.'
        });
      }

      const result = await answerAttachmentQuestion({
        taskId: task._id,
        attachmentId: attachment._id,
        question
      });

      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

// ========================================
// DELETE TASK
// DELETE /api/tasks/:id
// ADMIN ONLY
// ========================================

router.delete(
  '/:id',
  authorizeRoles('admin'),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid task ID'
        });
      }

      const task = await Task.findByIdAndDelete(req.params.id);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found'
        });
      }

      await DocumentChunk.deleteMany({ taskId: task._id });

      await recordActivity(req, 'task_deleted', task);

      await createTaskNotifications(
        req,
        'task_deleted',
        task
      );

      return res.status(200).json({
        success: true,
        message: 'Task deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
