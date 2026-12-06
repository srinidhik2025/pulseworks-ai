
import express from 'express';
import Activity from '../models/Activity.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All activity APIs require authentication
router.use(protect);

// GET: Retrieve recent workspace activities
router.get('/', async (req, res) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10);

    const limit = Number.isNaN(requestedLimit)
      ? 30
      : Math.min(Math.max(requestedLimit, 1), 100);

    const activities = await Activity.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('actor', 'name')
      .lean();

    const formattedActivities = activities.map(activity => ({
      _id: activity._id.toString(),
      actor: activity.actor?._id?.toString() || null,
      actorName: activity.actor?.name || 'Unknown user',
      action: activity.action,
      entityType: activity.entityType,
      entityId: activity.entityId?.toString() || null,
      entityTitle: activity.entityTitle,
      description: activity.description,
      createdAt: activity.createdAt
    }));

    return res.status(200).json({
      success: true,
      count: formattedActivities.length,
      data: formattedActivities
    });
  } catch (error) {
    console.error('Activity history error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve workspace activities.'
    });
  }
});

export default router;
