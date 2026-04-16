const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// Wallet balance is just a number on the user, no transaction history

// GET /api/wallet — Get wallet balance and (missing) transactions
router.get('/', authenticate, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: {
        balance: 0,
        transactions: []
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/wallet/topup — Add funds
router.post('/topup', authenticate, async (req, res, next) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      throw new AppError('Invalid amount', 400);
    }

    res.json({
      success: true,
      data: {
        balance: amount,
        transaction: {
          type: 'credit',
          amount,
          description: 'Wallet top-up',
          createdAt: new Date()
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
