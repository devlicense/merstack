const mongoose = require('mongoose');

const splitPaymentSchema = new mongoose.Schema({
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  initiator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  totalAmount: {
    type: Number,
    required: true
  },
  splitCount: {
    type: Number,
    required: true,
    min: 2,
    max: 4
  },
  perPersonAmount: {
    type: Number,
    required: true
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    email: String,
    status: {
      type: String,
      enum: ['pending', 'paid', 'declined', 'expired'],
      default: 'pending'
    },
    paidAt: Date,
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment'
    }
  }],
  status: {
    type: String,
    enum: ['pending', 'partially_paid', 'completed', 'expired', 'cancelled'],
    default: 'pending'
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

splitPaymentSchema.index({ booking: 1 });
splitPaymentSchema.index({ initiator: 1 });

module.exports = mongoose.model('SplitPayment', splitPaymentSchema);
