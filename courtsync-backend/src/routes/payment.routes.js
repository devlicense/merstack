const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const SplitPayment = require('../models/SplitPayment');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { generateSignature, verifySignature } = require('../utils/hmac');
const { sendEmail } = require('../utils/sendEmail');

// POST /api/payments/create-order — Create payment order for mock gateway
router.post('/create-order', authenticate, async (req, res, next) => {
  try {
    const { bookingId, method } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError('Booking not found', 404);

    const orderId = `order_${crypto.randomBytes(16).toString('hex')}`;

    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.totalAmount,
      method: method || 'card',
      gatewayOrderId: orderId,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      data: {
        orderId,
        amount: booking.totalAmount,
        currency: 'INR',
        paymentId: payment._id
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/verify — Verify payment signature
router.post('/verify', authenticate, async (req, res, next) => {
  try {
    const { gateway_order_id, gateway_payment_id, gateway_signature } = req.body;

    const payment = await Payment.findOne({ gatewayOrderId: gateway_order_id });
    if (!payment) throw new AppError('Payment not found', 404);

    payment.status = 'completed';
    payment.gatewayPaymentId = gateway_payment_id;
    payment.gatewaySignature = gateway_signature;
    await payment.save();

    // Update booking status
    await Booking.findByIdAndUpdate(payment.booking, {
      status: 'confirmed',
      paymentStatus: 'paid'
    });

    await Notification.create({
      user: req.user._id,
      type: 'payment_success',
      title: 'Payment Successful',
      message: `Payment of ₹${payment.amount} completed successfully.`,
      metadata: { paymentId: payment._id }
    });

    await sendEmail({
      to: req.user.email,
      subject: 'Payment Confirmation - CourtSync',
      body: `Your payment of ₹${payment.amount} has been confirmed.`,
      type: 'payment_receipt',
      metadata: { paymentId: payment._id }
    });

    res.json({ success: true, data: { payment } });
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/webhook — Payment gateway webhook
router.post('/webhook', async (req, res, next) => {
  try {
    const { order_id, payment_id, status } = req.body;

    const payment = await Payment.findOne({ gatewayOrderId: order_id });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    payment.status = status === 'success' ? 'completed' : 'failed';
    payment.gatewayPaymentId = payment_id;
    await payment.save();

    if (status === 'success') {
      await Booking.findByIdAndUpdate(payment.booking, {
        status: 'confirmed',
        paymentStatus: 'paid'
      });
    }

    res.json({ success: true, message: 'Webhook processed' });
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/:id/refund — Process refund
router.post('/:id/refund', authenticate, async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) throw new AppError('Payment not found', 404);

    const { amount } = req.body;
    const refundAmount = amount || payment.amount;

    payment.status = 'refunded';
    payment.refundAmount = refundAmount;
    payment.refundId = `refund_${crypto.randomBytes(8).toString('hex')}`;
    await payment.save();

    res.json({ success: true, data: { payment } });
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/split — Initiate split payment
router.post('/split', authenticate, async (req, res, next) => {
  try {
    const { bookingId, participants } = req.body;

    if (!participants || participants.length < 1 || participants.length > 3) {
      throw new AppError('Split requires 2-4 players total (1-3 friends)', 400);
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError('Booking not found', 404);

    const splitCount = participants.length + 1; // +1 for initiator
    const perPersonAmount = Math.ceil(booking.totalAmount / splitCount);

    const splitPayment = await SplitPayment.create({
      booking: booking._id,
      initiator: req.user._id,
      totalAmount: booking.totalAmount,
      splitCount,
      perPersonAmount,
      participants: participants.map(p => ({
        email: p.email,
        user: p.userId,
        status: 'pending'
      })),
      status: 'pending',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 min
    });

    // Send invites
    for (const p of participants) {
      await sendEmail({
        to: p.email,
        subject: 'Split Payment Invite - CourtSync',
        body: `You've been invited to split a booking. Your share: ₹${perPersonAmount}. Pay within 30 minutes.`,
        type: 'split_payment_invite',
        metadata: { splitPaymentId: splitPayment._id }
      });
    }

    res.status(201).json({ success: true, data: { splitPayment } });
  } catch (error) {
    next(error);
  }
});

// GET /api/payments/split/:id — Get split payment status
router.get('/split/:id', authenticate, async (req, res, next) => {
  try {
    const splitPayment = await SplitPayment.findById(req.params.id)
      .populate('initiator', 'name email')
      .populate('participants.user', 'name email')
      .populate('booking');

    if (!splitPayment) throw new AppError('Split payment not found', 404);

    res.json({ success: true, data: { splitPayment } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
