const express = require('express');
const router = express.Router();
const Court = require('../models/Court');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// POST /api/courts — Create court
router.post('/', authenticate, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const court = await Court.create(req.body);
    res.status(201).json({ success: true, data: { court } });
  } catch (error) {
    next(error);
  }
});

// PUT /api/courts/:id — Update court
router.put('/:id', authenticate, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const court = await Court.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!court) throw new AppError('Court not found', 404);
    res.json({ success: true, data: { court } });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/courts/:id — Delete court
router.delete('/:id', authenticate, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const court = await Court.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!court) throw new AppError('Court not found', 404);
    res.json({ success: true, message: 'Court deactivated' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
