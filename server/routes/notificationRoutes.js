
import express from 'express';
import mongoose from 'mongoose';

import Notification from '../models/Notification.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All notification APIs require authentication
router.use(protect);

// GET: Retrieve notifications
router.get('/', async (req, res) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10);

    const limit = Number.isNaN(requestedLimit)
      ? 30
      : Math.min(Math.max(requestedLimit, 1), 100);

    const notifications = await Notification.find({
      recipient: req.user.id
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender', 'name')
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false
    });

    const formattedNotifications = notifications.map(item => ({
      _id: item._id.toString(),
      sender: item.sender?._id?.toString() || null,
      senderName: item.sender?.name || 'Unknown user',
      type: item.type,
      title: item.title,
      message: item.message,
      entityId: item.entityId?.toString() || null,
      isRead: item.isRead,
      createdAt: item.createdAt
    }));

    return res.status(200).json({
      success: true,
      count: formattedNotifications.length,
      unreadCount,
      data: formattedNotifications
    });
  } catch (error) {
    console.error('Notification history error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve notifications.'
    });
  }
});

// PATCH: Mark one notification as read
router.patch('/:id/read', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID.'
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: id,
        recipient: req.user.id
      },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.'
    });
  } catch (error) {
    console.error('Mark notification read error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to update notification.'
    });
  }
});

// PATCH: Mark all notifications as read
router.patch('/read-all', async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipient: req.user.id,
        isRead: false
      },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.'
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to update notifications.'
    });
  }
});

// DELETE: Delete one notification
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID.'
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: id,
      recipient: req.user.id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully.'
    });
  } catch (error) {
    console.error('Delete notification error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to delete notification.'
    });
  }
});

// DELETE: Clear all notifications belonging to logged-in user
router.delete('/', async (req, res) => {
  try {
    const result = await Notification.deleteMany({
      recipient: req.user.id
    });

    return res.status(200).json({
      success: true,
      message: 'All notifications cleared.',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Clear notifications error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to clear notifications.'
    });
  }
});

export default router;
