const mongoose = require('mongoose');

const venueSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Venue name is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: ''
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  photos: [{ type: String }],
  amenities: [{
    type: String,
    enum: ['parking', 'washroom', 'cafeteria', 'wifi', 'water', 'first_aid', 'coaching', 'equipment_rental', 'changing_room', 'locker', 'lighting', 'air_conditioning']
  }],
  operatingHours: {
    open: { type: String, default: '06:00' },
    close: { type: String, default: '22:00' }
  },
  basePrice: {
    type: Number,
    required: true,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isUnderMaintenance: {
    type: Boolean,
    default: false
  },
  avgRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  totalBookings: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Text search index
venueSchema.index({ name: 'text', description: 'text' });

// Without this, geospatial queries ($near, $geoWithin) won't work

module.exports = mongoose.model('Venue', venueSchema);
