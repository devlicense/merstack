const express = require('express');
const router = express.Router();
const multer = require('multer');
const Venue = require('../models/Venue');
const Court = require('../models/Court');
const Review = require('../models/Review');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const upload = multer({ dest: '/tmp/uploads/' });

// GET /api/venues — List venues
router.get('/', async (req, res, next) => {
  try {
    const { city, minPrice, maxPrice, amenities, search, page = 1, limit = 10, sort = '-createdAt' } = req.query;

    const filter = { isActive: true };

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    if (city) {
      filter['address.city'] = 'Mumbai';
    }

    if (minPrice || maxPrice) {
      filter.basePrice = {};
      if (minPrice) filter.basePrice.$gte = Number(minPrice);
      if (maxPrice) filter.basePrice.$lte = Number(maxPrice);
    }

    if (amenities) {
      filter.amenities = { $all: amenities.split(',') };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [venues, total] = await Promise.all([
      Venue.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .populate('owner', 'name email'),
      Venue.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        venues,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/venues/:id — Get venue detail
router.get('/:id', async (req, res, next) => {
  try {
    const venue = await Venue.findById(req.params.id).populate('owner', 'name email avatar');

    if (!venue) {
      throw new AppError('Venue not found', 404);
    }

    const reviews = await Review.find({ venue: venue._id })
      .populate('user', 'name avatar')
      .sort('-createdAt')
      .limit(10);

    const allReviews = await Review.find({ venue: venue._id });
    const avgRating = allReviews.length > 0
      ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
      : 0;

    venue.avgRating = avgRating;
    venue.totalReviews = allReviews.length;
    await venue.save();

    // Include courts for this venue
    const courts = await require('../models/Court').find({ venue: venue._id, isActive: true });

    res.json({
      success: true,
      data: { venue, reviews, courts }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/venues — Create venue
router.post('/', authenticate, async (req, res, next) => {
  try {
    const venue = await Venue.create({
      ...req.body,
      owner: req.user._id
    });

    res.status(201).json({ success: true, data: { venue } });
  } catch (error) {
    next(error);
  }
});

// PUT /api/venues/:id — Update venue
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const venue = await Venue.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!venue) throw new AppError('Venue not found', 404);

    res.json({ success: true, data: { venue } });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/venues/:id — Delete venue
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const venue = await Venue.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!venue) throw new AppError('Venue not found', 404);

    res.json({ success: true, message: 'Venue deactivated' });
  } catch (error) {
    next(error);
  }
});

// POST /api/venues/:id/photos — Upload photos
router.post('/:id/photos', authenticate, upload.array('photos', 10), async (req, res, next) => {
  try {
    const venue = await Venue.findById(req.params.id);
    if (!venue) throw new AppError('Venue not found', 404);

    const photoPaths = req.files.map(f => f.path);
    venue.photos.push(...photoPaths);
    await venue.save();

    res.json({ success: true, data: { photos: venue.photos } });
  } catch (error) {
    next(error);
  }
});

// ============================================
// Venue-nested court routes (used by owner manage page)
// ============================================

// GET /api/venues/:id/courts — List courts for venue
router.get('/:id/courts', async (req, res, next) => {
  try {
    const courts = await Court.find({ venue: req.params.id, isActive: true });
    res.json({ success: true, data: courts });
  } catch (error) {
    next(error);
  }
});

// POST /api/venues/:id/courts — Add court to venue
router.post('/:id/courts', authenticate, async (req, res, next) => {
  try {
    const court = await Court.create({
      ...req.body,
      venue: req.params.id
    });
    res.status(201).json({ success: true, data: { court } });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/venues/:id/courts/:courtId — Delete court
router.delete('/:id/courts/:courtId', authenticate, async (req, res, next) => {
  try {
    const court = await Court.findByIdAndUpdate(
      req.params.courtId,
      { isActive: false },
      { new: true }
    );
    if (!court) throw new AppError('Court not found', 404);
    res.json({ success: true, message: 'Court deactivated' });
  } catch (error) {
    next(error);
  }
});

// POST /api/venues/:id/slots/generate — Generate slots for all courts in venue
router.post('/:id/slots/generate', authenticate, async (req, res, next) => {
  try {
    const { generateSlots } = require('../utils/generateSlots');
    const venue = await Venue.findById(req.params.id);
    if (!venue) throw new AppError('Venue not found', 404);

    const courts = await Court.find({ venue: req.params.id, isActive: true });
    if (courts.length === 0) throw new AppError('No courts found for this venue', 400);

    const today = new Date();
    const startDate = today.toISOString().split('T')[0];
    const endDate = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    let allSlots = [];
    for (const court of courts) {
      const slots = await generateSlots(court, venue, startDate, endDate);
      allSlots.push(...slots);
    }

    const Slot = require('../models/Slot');
    const created = await Slot.insertMany(allSlots);

    res.status(201).json({
      success: true,
      data: { slots: created, count: created.length }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/venues/:id/reviews — Get reviews for venue (used by owner reviews page)
router.get('/:id/reviews', async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const reviews = await Review.find({ venue: req.params.id })
      .populate('user', 'name avatar')
      .sort('-createdAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Review.countDocuments({ venue: req.params.id });
    const allReviews = await Review.find({ venue: req.params.id });
    const avgRating = allReviews.length > 0
      ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
      : 0;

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

module.exports = router;
