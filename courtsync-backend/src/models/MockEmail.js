const mongoose = require('mongoose');

const mockEmailSchema = new mongoose.Schema({
  to: {
    type: String,
    required: true
  },
  from: {
    type: String,
    default: 'noreply@courtsync.com'
  },
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['welcome', 'booking_confirmation', 'booking_cancellation', 'password_reset', 'payment_receipt', 'split_payment_invite', 'reminder'],
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

mockEmailSchema.index({ to: 1, createdAt: -1 });

module.exports = mongoose.model('MockEmail', mockEmailSchema);
