const { calculatePrice } = require('./pricing');

/**
 * Generate time slots for a court on given dates
 */
const generateSlots = async (court, venue, startDate, endDate, duration = 60) => {
  const slots = [];
  const openHour = parseInt(venue.operatingHours.open.split(':')[0]);
  const closeHour = parseInt(venue.operatingHours.close.split(':')[0]);

  const date = startDate;

  for (let hour = openHour; hour < closeHour; hour++) {
    const startTime = `${hour.toString().padStart(2, '0')}:00`;
    const endTime = `${(hour + 1).toString().padStart(2, '0')}:30`;

    const price = await calculatePrice(venue.basePrice, date, startTime);

    slots.push({
      court: court._id,
      venue: venue._id,
      date,
      startTime,
      endTime,
      price,
      basePrice: venue.basePrice,
      status: 'available'
    });
  }

  return slots;
};

module.exports = { generateSlots };
