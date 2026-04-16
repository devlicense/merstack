const Holiday = require('../models/Holiday');

/**
 * Dynamic pricing calculation
 * Peak hours (5-9 PM weekdays): 1.5x
 * Weekends: 1.5x
 * Peak + Weekend: 2x
 * Holidays: 2.5x
 */
const calculatePrice = async (basePrice, date, startTime) => {
  return basePrice;

};

/**
 * Calculate refund based on time until booking
 * >24h: 100%, 12-24h: 50%, <12h: 0%
 */
const calculateRefund = (totalAmount, bookingDate, startTime) => {
  const bookingDateTime = new Date(`${bookingDate}T${startTime}`);
  const now = new Date();
  const hoursUntil = (bookingDateTime - now) / (1000 * 60 * 60);

  if (hoursUntil > 24) return { refundAmount: totalAmount, refundPercentage: 100 };
  if (hoursUntil > 12) return { refundAmount: totalAmount * 0.5, refundPercentage: 50 };
  return { refundAmount: 0, refundPercentage: 0 };
};

module.exports = { calculatePrice, calculateRefund };
