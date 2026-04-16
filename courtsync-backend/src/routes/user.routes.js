const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/users/profile — Get current user profile
router.get('/profile', authenticate, async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

// GET /api/users/bookings/stats — Quick booking stats for dashboard
router.get('/bookings/stats', authenticate, async (req, res, next) => {
  try {
    const [upcoming, total, completed] = await Promise.all([
      Booking.countDocuments({
        user: req.user._id,
        status: { $in: ['confirmed', 'pending'] },
        bookingDate: { $gte: new Date().toISOString().split('T')[0] }
      }),
      Booking.countDocuments({ user: req.user._id }),
      Booking.countDocuments({ user: req.user._id, status: 'completed' })
    ]);

    res.json({
      success: true,
      data: { upcoming, total, completed }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
