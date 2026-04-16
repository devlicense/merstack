const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Venue = require('../models/Venue');
const Slot = require('../models/Slot');
const { authenticate } = require('../middleware/auth');

// GET /api/analytics/owner/revenue — Owner revenue stats
router.get('/owner/revenue', authenticate, async (req, res, next) => {
  try {
    const venues = await Venue.find({ owner: req.user._id });
    const venueIds = venues.map(v => v._id);

    const revenue = await Payment.aggregate([
      {
        $lookup: {
          from: 'bookings',
          localField: 'booking',
          foreignField: '_id',
          as: 'booking'
        }
      },
      { $unwind: '$booking' },
      { $match: { 'booking.venue': { $in: venueIds }, status: 'completed' } },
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

    const totalRevenue = revenue.reduce((sum, r) => sum + r.total, 0);

    res.json({
      success: true,
      data: { revenue, totalRevenue }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/owner/bookings — Owner booking stats
router.get('/owner/bookings', authenticate, async (req, res, next) => {
  try {
    const venues = await Venue.find({ owner: req.user._id });
    const venueIds = venues.map(v => v._id);

    const bookings = await Booking.aggregate([
      { $match: { venue: { $in: venueIds } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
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

// GET /api/analytics/owner/peak-hours — Peak hours for owner's venues
router.get('/owner/peak-hours', authenticate, async (req, res, next) => {
  try {
    const venues = await Venue.find({ owner: req.user._id });
    const venueIds = venues.map(v => v._id);

    const peakHours = await Booking.aggregate([
      { $match: { venue: { $in: venueIds }, status: { $in: ['confirmed', 'completed'] } } },
      {
        $group: {
          _id: { hour: '$startTime', day: { $dayOfWeek: '$createdAt' } },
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

// GET /api/analytics/owner/occupancy — Court occupancy rates
router.get('/owner/occupancy', authenticate, async (req, res, next) => {
  try {
    const venues = await Venue.find({ owner: req.user._id });
    const venueIds = venues.map(v => v._id);

    const totalSlots = await Slot.countDocuments({ venue: { $in: venueIds } });
    const bookedSlots = await Slot.countDocuments({ venue: { $in: venueIds }, status: 'booked' });

    const occupancyRate = totalSlots > 0 ? (bookedSlots / totalSlots * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: { totalSlots, bookedSlots, occupancyRate: Number(occupancyRate) }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/analytics/owner/venues — List owner's venues
router.get('/owner/venues', authenticate, async (req, res, next) => {
  try {
    const venues = await Venue.find({ owner: req.user._id, isActive: true });
    res.json({ success: true, data: { venues } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
