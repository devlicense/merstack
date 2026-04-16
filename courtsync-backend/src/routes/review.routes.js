const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Venue = require('../models/Venue');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// POST /api/reviews — Create review
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { venueId, bookingId, rating, comment } = req.body;

    const review = await Review.create({
      user: req.user._id,
      venue: venueId,
      booking: bookingId,
      rating,
      comment
    });

    const populated = await Review.findById(review._id).populate('user', 'name avatar');

    res.status(201).json({ success: true, data: { review: populated } });
  } catch (error) {
    next(error);
  }
});

// GET /api/reviews/venue/:venueId — List reviews for venue
router.get('/venue/:venueId', async (req, res, next) => {
  try {
    const { page = 1, limit = 10, sort = '-createdAt' } = req.query;

    const reviews = await Review.find({ venue: req.params.venueId })
      .populate('user', 'name avatar')
      .sort(sort)
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const allReviews = await Review.find({ venue: req.params.venueId });
    const avgRating = allReviews.length > 0
      ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
      : 0;

    const total = await Review.countDocuments({ venue: req.params.venueId });

    res.json({
      success: true,
      data: {
        reviews,
        avgRating: Math.round(avgRating * 10) / 10,
        total,
        pagination: { page: Number(page), limit: Number(limit), total }
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/reviews/search — Search reviews
router.get('/search', async (req, res, next) => {
  try {
    const { q } = req.query;

    const reviews = await Review.find({
      comment: { $regex: q, $options: 'i' }
    })
    .populate('user', 'name avatar')
    .populate('venue', 'name')
    .limit(20);

    res.json({ success: true, data: { reviews } });
  } catch (error) {
    next(error);
  }
});

// POST /api/reviews/:id/flag — Flag a review
router.post('/:id/flag', authenticate, async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Review not found', 404);

    review.isFlagged = true;
    review.flaggedBy = req.user._id;
    review.flagReason = req.body.reason || '';
    await review.save();

    res.json({ success: true, data: { review } });
  } catch (error) {
    next(error);
  }
});

// PUT /api/reviews/:id/moderate — Moderate a review (admin)
router.put('/:id/moderate', authenticate, async (req, res, next) => {
  try {
    const { action, note } = req.body;

    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Review not found', 404);

    if (action === 'hide') {
      review.isVisible = false;
    } else if (action === 'approve') {
      review.isFlagged = false;
      review.isVisible = true;
    }

    review.moderatedBy = req.user._id;
    review.moderationNote = note || '';
    await review.save();

    res.json({ success: true, data: { review } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
