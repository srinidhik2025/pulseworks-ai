
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import User from '../models/User.js';
import sanitizeInput from '../middleware/sanitizeInput.js';

import {
  protect,
  authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Sanitize incoming data
router.use(sanitizeInput);

// All user management APIs require Admin access
router.use(protect, authorizeRoles('admin'));

// Allowed user fields
const getAllowedFields = (body = {}) => {
  const allowedFields = ['name', 'email', 'password', 'role'];
  const cleanData = {};

  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) {
      cleanData[field] = body[field];
    }
  }

  return cleanData;
};

// ========================================
// CREATE USER
// POST /api/users
// ADMIN ONLY
// ========================================

router.post('/', async (req, res, next) => {
  try {
    const userData = getAllowedFields(req.body);

    if (
      typeof userData.password !== 'string' ||
      userData.password.length < 8 ||
      Buffer.byteLength(userData.password, 'utf8') > 72
    ) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters and no more than 72 bytes'
      });
    }

    // Hash password before saving
    userData.password = await bcrypt.hash(
      userData.password,
      12
    );

    const user = await User.create(userData);

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// READ ALL USERS
// GET /api/users
// ADMIN ONLY
// ========================================

router.get('/', async (req, res, next) => {
  try {
    const users = await User.find().select('-password');

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// READ SINGLE USER
// GET /api/users/:id
// ADMIN ONLY
// ========================================

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const user = await User.findById(req.params.id)
      .select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// UPDATE USER
// PATCH /api/users/:id
// ADMIN ONLY
// ========================================

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const updateData = getAllowedFields(req.body);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid user fields provided'
      });
    }

    if (
      updateData.role !== undefined &&
      req.params.id.toLowerCase() === req.user.id
    ) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own role'
      });
    }

    if (updateData.password !== undefined) {
      if (
        typeof updateData.password !== 'string' ||
        updateData.password.length < 8 ||
        Buffer.byteLength(updateData.password, 'utf8') > 72
      ) {
        return res.status(400).json({
          success: false,
          message: 'Password must contain at least 8 characters and no more than 72 bytes'
        });
      }

      updateData.password = await bcrypt.hash(
        updateData.password,
        12
      );
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// DELETE USER
// DELETE /api/users/:id
// ADMIN ONLY
// ========================================

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    // Prevent an Admin from deleting their own account
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
