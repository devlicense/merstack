const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Venue = require('../models/Venue');
const Review = require('../models/Review');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/admin/stats — Dashboard stats
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const [totalUsers, totalBookings, totalVenues, totalRevenue] = await Promise.all([
      User.countDocuments(),
      Booking.countDocuments(),
      Venue.countDocuments({ isActive: true }),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalBookings,
        totalVenues,
        totalRevenue: totalRevenue[0]?.total || 0
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/revenue — Revenue analytics
router.get('/revenue', authenticate, async (req, res, next) => {
  try {
    const revenue = await Payment.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]);

    res.json({ success: true, data: { revenue } });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/bookings — Booking analytics
router.get('/bookings', authenticate, async (req, res, next) => {
  try {
    const bookings = await Booking.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]);

    res.json({ success: true, data: { bookings } });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/users — List/manage users
router.get('/users', authenticate, async (req, res, next) => {
  try {
    const { role, page = 1, limit = 20, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -refreshToken')
        .sort('-createdAt')
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: { users, pagination: { page: Number(page), limit: Number(limit), total } }
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/users/:id — Update user role/status
router.put('/users/:id', authenticate, async (req, res, next) => {
  try {
    const { role, isVerified } = req.body;
    const updates = {};
    if (role) updates.role = role;
    if (isVerified !== undefined) updates.isVerified = isVerified;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
    if (!user) throw new AppError('User not found', 404);

    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/users/:id/role — Change user role
router.put('/users/:id/role', authenticate, async (req, res, next) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/reviews — List flagged reviews
router.get('/reviews', authenticate, async (req, res, next) => {
  try {
    const { flagged } = req.query;
    const filter = flagged === 'true' ? { isFlagged: true } : {};
    const reviews = await Review.find(filter)
      .populate('user', 'name avatar email')
      .populate('venue', 'name')
      .sort('-createdAt')
      .limit(50);
    res.json({ success: true, data: reviews });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/reviews/:id/approve — Approve a flagged review
router.put('/reviews/:id/approve', authenticate, async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isFlagged: false, isVisible: true, moderatedBy: req.user._id },
      { new: true }
    );
    if (!review) throw new AppError('Review not found', 404);
    res.json({ success: true, data: { review } });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/reviews/:id/hide — Hide a review
router.put('/reviews/:id/hide', authenticate, async (req, res, next) => {
  try {
    // Moderation is complete once the admin hides the review — clear isFlagged
    // so the review disappears from the flagged-reviews list. Without this, the
    // UI fetches ?flagged=true and the hidden review keeps coming back.
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isFlagged: false, isVisible: false, moderatedBy: req.user._id },
      { new: true }
    );
    if (!review) throw new AppError('Review not found', 404);
    res.json({ success: true, data: { review } });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/peak-hours — Peak hours analysis
router.get('/peak-hours', authenticate, async (req, res, next) => {
  try {
    const peakHours = await Booking.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      {
        $group: {
          _id: '$startTime',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({ success: true, data: { peakHours } });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/top-venues — Top performing venues
router.get('/top-venues', authenticate, async (req, res, next) => {
  try {
    const topVenues = await Booking.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      {
        $group: {
          _id: '$venue',
          bookingCount: { $sum: 1 },
          revenue: { $sum: '$totalAmount' }
        }
      },
      { $sort: { bookingCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'venues',
          localField: '_id',
          foreignField: '_id',
          as: 'venue'
        }
      },
      { $unwind: '$venue' }
    ]);

    res.json({ success: true, data: { topVenues } });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/audit-logs — Audit logs
router.get('/audit-logs', authenticate, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: { logs: [], total: 0 }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/webhooks — Webhook logs
router.get('/webhooks', authenticate, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: { logs: [], total: 0 }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
