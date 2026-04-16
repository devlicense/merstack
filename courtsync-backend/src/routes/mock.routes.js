const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const MockEmail = require('../models/MockEmail');
const { generateSignature } = require('../utils/hmac');

// GET /api/mock/payment — Render mock payment page data
router.get('/payment', async (req, res) => {
  const { orderId, amount, currency = 'INR' } = req.query;

  res.json({
    success: true,
    data: {
      orderId,
      amount: Number(amount),
      currency,
      methods: ['card', 'upi', 'wallet', 'net_banking'],
      testCards: {
        success: '4111111111111111',
        failure: '4000000000000002'
      }
    }
  });
});

// POST /api/mock/payment/process — Process mock payment
router.post('/payment/process', async (req, res) => {
  const { orderId, method, cardNumber } = req.body;

  // Simulate payment processing
  const isSuccess = cardNumber !== '4000000000000002';
  const paymentId = `pay_${crypto.randomBytes(16).toString('hex')}`;

  const signature = isSuccess ? generateSignature(orderId, paymentId) : '';

  // Simulate slight delay
  await new Promise(resolve => setTimeout(resolve, 500));

  res.json({
    success: isSuccess,
    data: {
      orderId,
      paymentId,
      status: isSuccess ? 'success' : 'failed',
      signature,
      method
    }
  });
});

// GET /api/mock/emails — List mock emails (dev dashboard)
router.get('/emails', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, to, type } = req.query;
    const filter = {};
    if (to) filter.to = to;
    if (type) filter.type = type;

    const [emails, total] = await Promise.all([
      MockEmail.find(filter).sort('-createdAt').skip((Number(page) - 1) * Number(limit)).limit(Number(limit)),
      MockEmail.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: { emails, pagination: { page: Number(page), limit: Number(limit), total } }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
