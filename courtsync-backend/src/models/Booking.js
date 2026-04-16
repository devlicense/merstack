const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  venue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Venue',
    required: true
  },
  court: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Court',
    required: true
  },
  slot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Slot',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'locked', 'confirmed', 'completed', 'cancelled'],
    default: 'pending'
  },
  totalAmount: {
    type: Number,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded', 'partially_refunded', 'failed'],
    default: 'pending'
  },
  bookingDate: {
    type: String, // 'YYYY-MM-DD'
    required: true
  },
  startTime: {
    type: String, // 'HH:mm'
    required: true
  },
  endTime: {
    type: String, // 'HH:mm'
    required: true
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringWeeks: {
    type: Number,
    default: 0
  },
  recurringDay: {
    type: Number, // 0-6 (Sunday-Saturday)
    default: null
  },
  parentBooking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null
  },
  cancellationReason: {
    type: String,
    default: ''
  },
  refundAmount: {
    type: Number,
    default: 0
  },
  refundPercentage: {
    type: Number,
    default: 0
  },
  players: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Without this, double-booking is possible

bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ venue: 1, bookingDate: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
