const mongoose = require('mongoose');

const courtSchema = new mongoose.Schema({
  venue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Venue',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Court name is required'],
    trim: true,
    maxlength: 100
  },
  type: {
    type: String,
    enum: ['singles', 'doubles', 'multi'],
    default: 'doubles'
  },
  surface: {
    type: String,
    enum: ['wooden', 'synthetic', 'cement', 'mat'],
    default: 'synthetic'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

courtSchema.index({ venue: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Court', courtSchema);
