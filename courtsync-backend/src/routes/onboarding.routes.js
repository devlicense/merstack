const express = require('express');
const router = express.Router();
const Venue = require('../models/Venue');
const Court = require('../models/Court');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// POST /api/onboarding/venue — Create venue during onboarding (step 1-2)
router.post('/venue', authenticate, async (req, res, next) => {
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

// POST /api/onboarding/courts — Add courts to venue (step 3)
router.post('/courts', authenticate, async (req, res, next) => {
  try {
    const { venueId, courts } = req.body;

    const venue = await Venue.findById(venueId);
    if (!venue) throw new AppError('Venue not found', 404);

    const createdCourts = await Court.insertMany(
      courts.map(c => ({ ...c, venue: venueId }))
    );

    res.status(201).json({ success: true, data: { courts: createdCourts } });
  } catch (error) {
    next(error);
  }
});

// POST /api/onboarding/complete — Complete onboarding (step 4)
router.post('/complete', authenticate, async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { onboardingComplete: true, role: 'owner' },
      { new: true }
    ).select('-password');

    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
