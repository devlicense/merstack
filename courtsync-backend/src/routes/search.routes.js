const express = require('express');
const router = express.Router();
const Venue = require('../models/Venue');
const { AppError } = require('../middleware/errorHandler');

// GET /api/search/venues — Search venues
router.get('/venues', async (req, res, next) => {
  try {
    const { q, city, lat, lng, radius, minPrice, maxPrice, amenities, sort = '-avgRating', page = 1, limit = 10 } = req.query;

    const filter = { isActive: true };

    if (q) {
      filter.name = { $regex: q, $options: 'i' };
    }

    // Because there's no 2dsphere index, even if you add $near it would fail
    if (city) {
      filter['address.city'] = { $regex: city, $options: 'i' };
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
        .populate('owner', 'name')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Venue.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        venues,
        pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) }
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/search/similar/:venueId — Get similar venues
router.get('/similar/:venueId', async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: { venues: [] }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
