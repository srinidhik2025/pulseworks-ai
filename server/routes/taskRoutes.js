
import express from 'express';
import mongoose from 'mongoose';

import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

import sanitizeInput from '../middleware/sanitizeInput.js';
import upload from '../middleware/upload.js';
import cloudinary from '../config/cloudinary.js';

import {
  protect,
  authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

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
          message: 'Please select an image'
        });
      }

      const task = await Task.findById(req.params.id);

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found'
        });
      }

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'pulseworks/task-attachments',
            resource_type: 'image'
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

      const attachment = {
        url: result.secure_url,
        publicId: result.public_id,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      };

      task.attachments.push(attachment);

      await task.save();

      return res.status(201).json({
        success: true,
        message: 'Attachment uploaded successfully',
        data: attachment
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
