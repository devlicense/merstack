const mongoose = require('mongoose');

const holidaySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: String, // 'YYYY-MM-DD'
    required: true,
    unique: true
  },
  multiplier: {
    type: Number,
    default: 2.5
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

holidaySchema.index({ date: 1 });

module.exports = mongoose.model('Holiday', holidaySchema);
