const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  court: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Court',
    required: true
  },
  venue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Venue',
    required: true
  },
  date: {
    type: String, // 'YYYY-MM-DD' format
    required: true
  },
  startTime: {
    type: String, // 'HH:mm' format
    required: true
  },
  endTime: {
    type: String, // 'HH:mm' format
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  basePrice: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['available', 'locked', 'booked', 'maintenance'],
    default: 'available'
  },
  lockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  lockedAt: {
    type: Date,
    default: null
  },
  lockExpiresAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

slotSchema.index({ court: 1, date: 1, startTime: 1 });
slotSchema.index({ venue: 1, date: 1 });
slotSchema.index({ status: 1 });

module.exports = mongoose.model('Slot', slotSchema);
