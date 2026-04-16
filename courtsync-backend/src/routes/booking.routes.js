const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const Venue = require('../models/Venue');
const Court = require('../models/Court');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { sendEmail } = require('../utils/sendEmail');

// POST /api/bookings — Create booking
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { slotId, venueId, courtId, notes } = req.body;

    const slot = await Slot.findById(slotId);
    if (!slot) throw new AppError('Slot not found', 404);

    const booking = await Booking.create({
      user: req.user._id,
      venue: venueId || slot.venue,
      court: courtId || slot.court,
      slot: slotId,
      status: 'pending',
      totalAmount: slot.price,
      bookingDate: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      notes
    });

    // Update slot status
    slot.status = 'booked';
    await slot.save();

    await sendEmail({
      to: req.user.email,
      subject: 'Booking Confirmation - CourtSync',
      body: `Your booking for ${slot.date} at ${slot.startTime} has been created.`,
      type: 'booking_confirmation',
      metadata: { bookingId: booking._id }
    });

    // Create notification
    await Notification.create({
      user: req.user._id,
      type: 'booking_confirmed',
      title: 'Booking Created',
      message: `Your booking for ${slot.date} at ${slot.startTime} has been created.`,
      metadata: { bookingId: booking._id }
    });

    res.status(201).json({ success: true, data: { booking } });
  } catch (error) {
    next(error);
  }
});

// GET /api/bookings — List user bookings
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const bookings = await Booking.find(filter)
      .populate('venue', 'name address photos')
      .populate('court', 'name type')
      .populate('slot', 'date startTime endTime price')
      .sort('-createdAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Booking.countDocuments(filter);

    res.json({
      success: true,
      data: {
        bookings,
        pagination: { page: Number(page), limit: Number(limit), total }
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/bookings/:id — Get booking detail
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('venue', 'name address photos phone email')
      .populate('court', 'name type surface')
      .populate('slot')
      .populate('user', 'name email phone')
      .populate('players', 'name email');

    if (!booking) throw new AppError('Booking not found', 404);

    // Verify ownership or admin
    if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('Not authorized', 403);
    }

    res.json({ success: true, data: { booking } });
  } catch (error) {
    next(error);
  }
});

// POST /api/bookings/:id/cancel — Cancel booking
router.post('/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError('Booking not found', 404);

    if (booking.user.toString() !== req.user._id.toString()) {
      throw new AppError('Not authorized', 403);
    }

    if (['cancelled', 'completed'].includes(booking.status)) {
      throw new AppError('Booking cannot be cancelled', 400);
    }

    booking.status = 'cancelled';
    booking.cancellationReason = req.body.reason || '';
    booking.refundAmount = booking.totalAmount;
    booking.refundPercentage = 100;
    await booking.save();

    // Release the slot
    await Slot.findByIdAndUpdate(booking.slot, { status: 'available', lockedBy: null, lockedAt: null, lockExpiresAt: null });

    // Notify
    await Notification.create({
      user: req.user._id,
      type: 'booking_cancelled',
      title: 'Booking Cancelled',
      message: `Your booking has been cancelled. Refund: ₹${booking.refundAmount}`,
      metadata: { bookingId: booking._id }
    });

    await sendEmail({
      to: req.user.email,
      subject: 'Booking Cancelled - CourtSync',
      body: `Your booking for ${booking.bookingDate} has been cancelled. Refund of ₹${booking.refundAmount} will be processed.`,
      type: 'booking_cancellation',
      metadata: { bookingId: booking._id }
    });

    res.json({ success: true, data: { booking } });
  } catch (error) {
    next(error);
  }
});

// POST /api/bookings/recurring — Create recurring booking
router.post('/recurring', authenticate, async (req, res, next) => {
  try {
    const { slotId, weeks, dayOfWeek } = req.body;

    const sourceSlot = await Slot.findById(slotId).populate('court');
    if (!sourceSlot) throw new AppError('Slot not found', 404);

    const bookings = [];

    for (let i = 0; i < weeks; i++) {
      const date = new Date(sourceSlot.date);
      date.setDate(date.getDate() + (i * 7));
      const dateStr = date.toISOString().split('T')[0];

      // Find or create slot for that date
      let slot = await Slot.findOne({
        court: sourceSlot.court._id,
        date: dateStr,
        startTime: sourceSlot.startTime
      });

      if (!slot) {
        slot = await Slot.create({
          court: sourceSlot.court._id,
          venue: sourceSlot.venue,
          date: dateStr,
          startTime: sourceSlot.startTime,
          endTime: sourceSlot.endTime,
          price: sourceSlot.price,
          basePrice: sourceSlot.basePrice,
          status: 'booked'
        });
      } else if (slot.status !== 'available') {
        continue;
      } else {
        slot.status = 'booked';
        await slot.save();
      }

      const booking = await Booking.create({
        user: req.user._id,
        venue: sourceSlot.venue,
        court: sourceSlot.court._id,
        slot: slot._id,
        status: 'confirmed',
        totalAmount: slot.price,
        bookingDate: dateStr,
        startTime: sourceSlot.startTime,
        endTime: sourceSlot.endTime,
        isRecurring: true,
        recurringWeeks: weeks,
        recurringDay: dayOfWeek,
        parentBooking: bookings.length > 0 ? bookings[0]._id : undefined
      });

      bookings.push(booking);
    }

    res.status(201).json({
      success: true,
      data: { bookings, count: bookings.length }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
