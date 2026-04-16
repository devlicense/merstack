const express = require('express');
const router = express.Router();
const Slot = require('../models/Slot');
const Court = require('../models/Court');
const Venue = require('../models/Venue');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { generateSlots } = require('../utils/generateSlots');

// GET /api/slots/court/:courtId — Get slots by court + date
router.get('/court/:courtId', async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) throw new AppError('Date query parameter is required', 400);

    const slots = await Slot.find({
      court: req.params.courtId,
      date
    }).sort('startTime');

    res.json({ success: true, data: { slots } });
  } catch (error) {
    next(error);
  }
});

// GET /api/slots/venue/:venueId — Get slots by venue + date range
router.get('/venue/:venueId', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate) throw new AppError('startDate is required', 400);

    const filter = {
      venue: req.params.venueId,
      date: { $gte: startDate }
    };
    if (endDate) filter.date.$lte = endDate;

    const slots = await Slot.find(filter)
      .populate('court', 'name type surface')
      .sort('date startTime');

    res.json({ success: true, data: { slots } });
  } catch (error) {
    next(error);
  }
});

// POST /api/slots/generate — Generate slots for a court
router.post('/generate', authenticate, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const { courtId, startDate, endDate } = req.body;

    const court = await Court.findById(courtId);
    if (!court) throw new AppError('Court not found', 404);

    const venue = await Venue.findById(court.venue);
    if (!venue) throw new AppError('Venue not found', 404);

    const slots = await generateSlots(court, venue, startDate, endDate);
    const created = await Slot.insertMany(slots);

    res.status(201).json({
      success: true,
      data: { slots: created, count: created.length }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/slots/:slotId/lock — Lock a slot for checkout
router.post('/:slotId/lock', authenticate, async (req, res, next) => {
  try {
    const slot = await Slot.findById(req.params.slotId);
    if (!slot) throw new AppError('Slot not found', 404);

    if (slot.status !== 'available') {
      throw new AppError('Slot is not available', 409);
    }

    slot.status = 'locked';
    slot.lockedBy = req.user._id;
    slot.lockedAt = new Date();
    slot.lockExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await slot.save();

    res.json({
      success: true,
      data: {
        slot,
        lockExpiresAt: slot.lockExpiresAt
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
