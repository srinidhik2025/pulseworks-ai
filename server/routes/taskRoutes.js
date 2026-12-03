
import express from 'express';
import mongoose from 'mongoose';

import Task from '../models/Task.js';
import sanitizeInput from '../middleware/sanitizeInput.js';
import upload from '../middleware/upload.js';
import cloudinary from '../config/cloudinary.js';

import {
  protect,
  authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Sanitize incoming data
router.use(sanitizeInput);

// All task APIs require login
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
// CREATE TASK
// POST /api/tasks
// Admin and Member
// ========================================

router.post('/', async (req, res, next) => {
  try {
    const taskData = getAllowedFields(req.body);

    const task = await Task.create(taskData);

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
// Admin and Member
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
// Admin and Member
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
// Admin and Member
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
// Admin and Member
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

      // Upload image to Cloudinary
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

      // Save attachment details in MongoDB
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
