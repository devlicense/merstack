require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Venue = require('./models/Venue');
const Court = require('./models/Court');
const Slot = require('./models/Slot');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const SplitPayment = require('./models/SplitPayment');
const Review = require('./models/Review');
const Notification = require('./models/Notification');
const MockEmail = require('./models/MockEmail');
const Holiday = require('./models/Holiday');

// ─── Helpers ─────────────────────────────────────────────
const cities = [
  { city: 'Mumbai', state: 'Maharashtra', coords: [72.8777, 19.0760] },
  { city: 'Bangalore', state: 'Karnataka', coords: [77.5946, 12.9716] },
  { city: 'Delhi', state: 'Delhi', coords: [77.1025, 28.7041] }
];

const venueNames = [
  'Shuttle Zone', 'SmashPoint Arena', 'NetPlay Sports', 'CourtKings Hub',
  'Feather & Racket Club', 'Ace Badminton Center', 'Rally Point',
  'DriveShuttle Sports', 'TopSpin Arena', 'BirdieNest Courts'
];

const amenitiesList = ['parking', 'washroom', 'cafeteria', 'wifi', 'water', 'first_aid', 'coaching', 'equipment_rental', 'changing_room', 'locker', 'lighting', 'air_conditioning'];

const firstNames = ['Arjun', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Anjali', 'Rohan', 'Meera', 'Karan', 'Divya', 'Aditya', 'Neha', 'Siddharth', 'Pooja', 'Varun', 'Shreya', 'Nikhil', 'Riya', 'Akash', 'Ishita', 'Gaurav', 'Kavya', 'Mohit', 'Tanvi', 'Harsh', 'Ananya', 'Jay', 'Simran', 'Dev', 'Nisha', 'Raj', 'Komal', 'Aman', 'Sakshi', 'Kunal', 'Megha', 'Sahil', 'Tanya', 'Vivek', 'Bhavna', 'Omar', 'Fatima', 'Kabir', 'Zara', 'Rishi', 'Aisha', 'Manav', 'Kiara', 'Yash', 'Diya'];
const lastNames = ['Sharma', 'Patel', 'Kumar', 'Singh', 'Reddy', 'Gupta', 'Nair', 'Joshi', 'Verma', 'Iyer', 'Das', 'Bhat', 'Rao', 'Mehta', 'Chatterjee', 'Pillai', 'Malhotra', 'Banerjee', 'Desai', 'Mukherjee'];

const reviewComments = [
  'Great courts and facilities! Will definitely come back.',
  'Clean and well-maintained. Staff was friendly.',
  'Good lighting for evening games. Parking could be better.',
  'Excellent synthetic courts. Perfect for serious players.',
  'Affordable prices for the quality offered.',
  'The cafeteria has great snacks. Courts are top-notch.',
  'Been playing here for months. Consistently good experience.',
  'Air conditioning makes a huge difference. Love it!',
  'Could use better equipment rental options.',
  'Best badminton venue in the city. Highly recommend!',
  'Washrooms need improvement but courts are fantastic.',
  'Coaching facility is a great addition.',
  'Weekday mornings are the best time to play here.',
  'Surface quality is excellent. No complaints.',
  'Friendly community of players. Good vibes overall.',
  'Location is convenient. Easy to reach by metro.',
  'Booking process was smooth. No hiccups at all.',
  'Courts were a bit crowded on weekends but manageable.',
  'Love the new equipment rental service they added!',
  'Would give 6 stars if I could. Absolutely brilliant.'
];

const venueDescriptions = [
  'Premium badminton facility with state-of-the-art courts and professional-grade surfaces. Perfect for both casual rallies and competitive matches. Our expert coaching staff helps players of all levels improve their game.',
  'Modern indoor courts with excellent lighting and climate control. We pride ourselves on maintaining the highest quality playing surfaces. Walk-ins welcome, but booking ahead guarantees your preferred time slot.',
  'A haven for badminton enthusiasts. Our facility features multiple court types, a well-stocked pro shop, and a cozy cafeteria. Regular tournaments and social events keep our community vibrant and growing.',
  'Where passion meets play. Our courts are designed to international standards with shock-absorbing surfaces that are easy on joints. Whether you are warming up for a tournament or just having fun with friends, this is your spot.',
  'The city\'s premier badminton destination. Three different court surfaces let you train for any condition. Our coaches include former national-level players who offer both group and private sessions.'
];

const venuePhotos = [
  [
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1613918431703-aa50889e3be6?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?w=800&h=500&fit=crop'
  ],
  [
    'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800&h=500&fit=crop'
  ],
  [
    'https://images.unsplash.com/photo-1613918431703-aa50889e3be6?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?w=800&h=500&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800&h=500&fit=crop'
  ]
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randomAmenities() {
  const n = rand(5, 9);
  return [...amenitiesList].sort(() => 0.5 - Math.random()).slice(0, n);
}
function dateStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().split('T')[0];
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for seeding...\n');

    // Clear everything
    await Promise.all([
      User.deleteMany({}), Venue.deleteMany({}), Court.deleteMany({}),
      Slot.deleteMany({}), Booking.deleteMany({}), Payment.deleteMany({}),
      SplitPayment.deleteMany({}), Review.deleteMany({}),
      Notification.deleteMany({}), MockEmail.deleteMany({}), Holiday.deleteMany({})
    ]);
    console.log('✓ Cleared all collections');

    // ═══════════════════════════════════════════════════════
    // USERS — 50 (1 admin + 5 owners + 44 players)
    // ═══════════════════════════════════════════════════════
    const users = [];

    // Admin
    users.push(await User.create({
      name: 'Admin User', email: 'admin@courtsync.com',
      password: 'admin123', role: 'admin', isVerified: true,
      phone: '+91-9000000001',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=AU&backgroundColor=6366f1'
    }));

    // 5 Owners
    for (let i = 0; i < 5; i++) {
      const name = `${firstNames[i]} ${lastNames[i]}`;
      users.push(await User.create({
        name, email: `owner${i + 1}@courtsync.com`,
        password: 'owner123', role: 'owner', isVerified: true,
        onboardingComplete: true,
        phone: `+91-90000000${10 + i}`,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=8b5cf6`
      }));
    }

    // 44 Players
    for (let i = 5; i < 49; i++) {
      const name = `${firstNames[i % firstNames.length]} ${pick(lastNames)}`;
      users.push(await User.create({
        name, email: `player${i - 4}@courtsync.com`,
        password: 'player123', role: 'player',
        isVerified: i < 42,
        phone: `+91-9${rand(100000000, 999999999)}`,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=3b82f6`
      }));
    }
    console.log(`✓ Created ${users.length} users (1 admin, 5 owners, 44 players)`);

    // Shorthand refs
    const admin = users[0];
    const owners = users.slice(1, 6);
    const players = users.slice(6);
    const player1 = players[0]; // player1@courtsync.com
    const player2 = players[1];
    const player3 = players[2];

    // ═══════════════════════════════════════════════════════
    // VENUES — 10 (2 per owner)
    // ═══════════════════════════════════════════════════════
    const venues = [];
    for (let i = 0; i < 10; i++) {
      const cityInfo = cities[i % cities.length];
      const owner = owners[i % 5];
      const basePrice = [300, 400, 500, 600, 500, 350, 450, 700, 550, 800][i];

      const venue = await Venue.create({
        name: venueNames[i],
        description: venueDescriptions[i % venueDescriptions.length],
        owner: owner._id,
        address: {
          street: `${rand(1, 500)} ${['MG Road', 'Park Street', 'Brigade Road', 'Linking Road', 'FC Road', 'Station Road', 'Ring Road', 'Lake View Road', 'Sector 15', 'Koramangala 4th Block'][i]}`,
          city: cityInfo.city,
          state: cityInfo.state,
          zipCode: `${rand(100000, 999999)}`
        },
        location: {
          type: 'Point',
          coordinates: [
            cityInfo.coords[0] + (Math.random() - 0.5) * 0.08,
            cityInfo.coords[1] + (Math.random() - 0.5) * 0.08
          ]
        },
        phone: `+91-${rand(7000000000, 9999999999)}`,
        email: `info@${venueNames[i].toLowerCase().replace(/[^a-z]/g, '')}.com`,
        photos: venuePhotos[i % venuePhotos.length],
        amenities: randomAmenities(),
        operatingHours: { open: '06:00', close: '22:00' },
        basePrice,
        isActive: true,
        avgRating: +(3.5 + Math.random() * 1.4).toFixed(1),
        totalReviews: rand(10, 40),
        totalBookings: rand(50, 300)
      });
      venues.push(venue);
    }
    console.log(`✓ Created ${venues.length} venues`);

    // ═══════════════════════════════════════════════════════
    // COURTS — 30 (3 per venue)
    // ═══════════════════════════════════════════════════════
    const courts = [];
    const courtConfigs = [
      { name: 'Court A', type: 'doubles', surface: 'synthetic' },
      { name: 'Court B', type: 'singles', surface: 'wooden' },
      { name: 'Court C', type: 'multi', surface: 'mat' }
    ];
    for (const venue of venues) {
      for (const cfg of courtConfigs) {
        courts.push(await Court.create({ venue: venue._id, ...cfg, isActive: true }));
      }
    }
    console.log(`✓ Created ${courts.length} courts`);

    // ═══════════════════════════════════════════════════════
    // SLOTS — past 7 days + future 7 days (for realistic bookings)
    // ═══════════════════════════════════════════════════════
    const allSlots = [];
    for (const court of courts) {
      const venue = venues.find(v => v._id.toString() === court.venue.toString());
      for (let day = -7; day <= 7; day++) {
        const date = dateStr(day);
        for (let hour = 6; hour < 22; hour++) {
          const startTime = `${hour.toString().padStart(2, '0')}:00`;
          const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`;

          let status = 'available';
          if (day < 0) {
            // Past: 40% booked (completed bookings)
            status = Math.random() < 0.4 ? 'booked' : 'available';
          } else if (day === 0) {
            // Today: 30% booked
            status = Math.random() < 0.3 ? 'booked' : 'available';
          } else {
            // Future: 25% booked
            status = Math.random() < 0.25 ? 'booked' : 'available';
          }

          allSlots.push({
            court: court._id,
            venue: venue._id,
            date, startTime, endTime,
            price: venue.basePrice,
            basePrice: venue.basePrice,
            status
          });
        }
      }
    }
    const createdSlots = await Slot.insertMany(allSlots);
    console.log(`✓ Created ${createdSlots.length} slots (past + future)`);

    // ═══════════════════════════════════════════════════════
    // BOOKINGS — ensure test accounts have bookings
    // ═══════════════════════════════════════════════════════
    const bookedSlots = createdSlots.filter(s => s.status === 'booked');
    const bookings = [];
    let slotIdx = 0;

    // Helper to create a booking for a specific user
    async function makeBooking(user, slot, status) {
      const isPast = new Date(slot.date) < new Date(dateStr(0));
      const finalStatus = status || (isPast ? pick(['completed', 'completed', 'cancelled']) : pick(['confirmed', 'confirmed', 'pending']));
      const booking = await Booking.create({
        user: user._id,
        venue: slot.venue,
        court: slot.court,
        slot: slot._id,
        status: finalStatus,
        totalAmount: slot.price,
        paymentStatus: finalStatus === 'cancelled' ? 'refunded' : 'paid',
        bookingDate: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        refundAmount: finalStatus === 'cancelled' ? slot.price : 0,
        refundPercentage: finalStatus === 'cancelled' ? 100 : 0
      });
      bookings.push(booking);
      return booking;
    }

    // Player1 gets 15 bookings (mix of statuses)
    for (let i = 0; i < 15 && slotIdx < bookedSlots.length; i++, slotIdx++) {
      const statuses = ['confirmed', 'confirmed', 'completed', 'completed', 'completed', 'pending', 'cancelled'];
      await makeBooking(player1, bookedSlots[slotIdx], statuses[i % statuses.length]);
    }

    // Player2 gets 10 bookings
    for (let i = 0; i < 10 && slotIdx < bookedSlots.length; i++, slotIdx++) {
      await makeBooking(player2, bookedSlots[slotIdx]);
    }

    // Player3 gets 8 bookings
    for (let i = 0; i < 8 && slotIdx < bookedSlots.length; i++, slotIdx++) {
      await makeBooking(player3, bookedSlots[slotIdx]);
    }

    // Remaining players get random bookings
    for (; slotIdx < Math.min(bookedSlots.length, 300); slotIdx++) {
      const player = pick(players);
      await makeBooking(player, bookedSlots[slotIdx]);
    }
    console.log(`✓ Created ${bookings.length} bookings (player1 has 15, player2 has 10, player3 has 8)`);

    // ═══════════════════════════════════════════════════════
    // PAYMENTS — one per booking
    // ═══════════════════════════════════════════════════════
    const payments = [];
    for (const booking of bookings) {
      const payment = await Payment.create({
        booking: booking._id,
        user: booking.user,
        amount: booking.totalAmount,
        status: booking.paymentStatus === 'refunded' ? 'refunded' : 'completed',
        method: pick(['card', 'upi', 'wallet', 'net_banking']),
        gatewayOrderId: `order_${Math.random().toString(36).substring(2, 18)}`,
        gatewayPaymentId: `pay_${Math.random().toString(36).substring(2, 18)}`,
        gatewaySignature: `sig_${Math.random().toString(36).substring(2, 18)}`
      });
      payments.push(payment);
    }
    console.log(`✓ Created ${payments.length} payments`);

    // ═══════════════════════════════════════════════════════
    // SPLIT PAYMENTS — 5 (some for player1)
    // ═══════════════════════════════════════════════════════
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed');
    const splitPayments = [];
    for (let i = 0; i < Math.min(5, confirmedBookings.length); i++) {
      const booking = confirmedBookings[i];
      const initiator = await User.findById(booking.user);
      const friends = [player2, player3].slice(0, rand(1, 2));
      const splitCount = friends.length + 1;
      const perPerson = Math.ceil(booking.totalAmount / splitCount);

      const sp = await SplitPayment.create({
        booking: booking._id,
        initiator: initiator._id,
        totalAmount: booking.totalAmount,
        splitCount,
        perPersonAmount: perPerson,
        participants: friends.map((f, idx) => ({
          user: f._id,
          email: f.email,
          status: idx === 0 ? 'paid' : pick(['pending', 'paid']),
          paidAt: idx === 0 ? new Date() : undefined
        })),
        status: 'partially_paid',
        expiresAt: new Date(Date.now() + 30 * 60 * 1000)
      });
      splitPayments.push(sp);
    }
    console.log(`✓ Created ${splitPayments.length} split payments`);

    // ═══════════════════════════════════════════════════════
    // REVIEWS — 100 (ensure each venue has some, player1 has some)
    // ═══════════════════════════════════════════════════════
    const reviews = [];

    // Player1 reviews 5 venues
    for (let i = 0; i < 5; i++) {
      const venue = venues[i];
      const playerBooking = bookings.find(b =>
        b.user.toString() === player1._id.toString() &&
        b.venue.toString() === venue._id.toString()
      );
      reviews.push(await Review.create({
        user: player1._id,
        venue: venue._id,
        booking: playerBooking?._id,
        rating: rand(3, 5),
        comment: reviewComments[i],
        isVisible: true,
        isFlagged: false
      }));
    }

    // Other players leave reviews across all venues
    for (let i = 0; i < 95; i++) {
      const venue = venues[i % venues.length];
      const player = pick(players);
      reviews.push(await Review.create({
        user: player._id,
        venue: venue._id,
        rating: rand(2, 5),
        comment: pick(reviewComments),
        isVisible: Math.random() > 0.05,
        isFlagged: Math.random() > 0.92,
        flaggedBy: Math.random() > 0.92 ? pick(players)._id : null,
        flagReason: Math.random() > 0.92 ? 'Inappropriate language' : ''
      }));
    }
    console.log(`✓ Created ${reviews.length} reviews (player1 has 5)`);

    // ═══════════════════════════════════════════════════════
    // NOTIFICATIONS — targeted to test accounts
    // ═══════════════════════════════════════════════════════
    const notifs = [];

    // Player1: 12 notifications (mix of read/unread)
    const player1Notifs = [
      { type: 'booking_confirmed', title: 'Booking Confirmed', message: `Your booking at ${venues[0].name} for ${dateStr(1)} at 18:00 has been confirmed. See you on the court!`, isRead: false },
      { type: 'payment_success', title: 'Payment Successful', message: `Payment of ₹${venues[0].basePrice} completed successfully via UPI.`, isRead: false },
      { type: 'reminder', title: 'Upcoming Booking Tomorrow', message: `Reminder: You have a booking at ${venues[1].name} tomorrow at 10:00. Don't forget your racket!`, isRead: false },
      { type: 'booking_cancelled', title: 'Booking Cancelled', message: `Your booking at ${venues[2].name} has been cancelled. Refund of ₹${venues[2].basePrice} will be processed within 3-5 days.`, isRead: true },
      { type: 'split_payment_request', title: 'Split Payment Invite', message: `${player2.name} invited you to split a booking at ${venues[3].name}. Your share: ₹${Math.ceil(venues[3].basePrice / 2)}.`, isRead: false },
      { type: 'review_response', title: 'Review Appreciated', message: `The owner of ${venues[0].name} thanked you for your review. They're glad you enjoyed the experience!`, isRead: true },
      { type: 'system', title: 'New Venues Added', message: 'Check out 3 new venues added in your city this week. Browse now to find your perfect court!', isRead: true },
      { type: 'booking_confirmed', title: 'Recurring Booking Set', message: `Your weekly booking at ${venues[4].name} every Saturday at 17:00 is confirmed for the next 4 weeks.`, isRead: true },
      { type: 'payment_success', title: 'Wallet Topped Up', message: 'Your wallet has been topped up with ₹1000. Use it for faster checkout!', isRead: false },
      { type: 'slot_available', title: 'Slot Now Available!', message: `Good news! A slot at ${venues[0].name} on ${dateStr(2)} at 19:00 is now available. Book it before someone else does!`, isRead: false },
      { type: 'reminder', title: 'Rate Your Experience', message: `How was your session at ${venues[1].name}? Leave a review to help other players find great venues.`, isRead: true },
      { type: 'system', title: 'Welcome to CourtSync!', message: 'Thanks for joining CourtSync! Browse venues, book courts, and start playing today.', isRead: true }
    ];
    for (const n of player1Notifs) {
      notifs.push(await Notification.create({ user: player1._id, ...n, metadata: {} }));
    }

    // Owner1: 8 notifications
    const owner1 = owners[0];
    const owner1Notifs = [
      { type: 'booking_confirmed', title: 'New Booking!', message: `${player1.name} booked Court A at ${venues[0].name} for ${dateStr(1)} at 18:00.`, isRead: false },
      { type: 'booking_confirmed', title: 'New Booking!', message: `${player2.name} booked Court B at ${venues[0].name} for ${dateStr(2)} at 10:00.`, isRead: false },
      { type: 'payment_success', title: 'Payment Received', message: `₹${venues[0].basePrice} received for booking at ${venues[0].name}.`, isRead: true },
      { type: 'review_response', title: 'New Review', message: `${player1.name} left a 5-star review on ${venues[0].name}: "Great courts and facilities!"`, isRead: false },
      { type: 'booking_cancelled', title: 'Booking Cancelled', message: `${player3.name} cancelled their booking at ${venues[0].name}. The slot is now available.`, isRead: true },
      { type: 'system', title: 'Weekly Report', message: `Your venue ${venues[0].name} had 23 bookings this week, up 15% from last week.`, isRead: true },
      { type: 'system', title: 'Payout Processed', message: `₹15,400 has been transferred to your bank account for last week's bookings.`, isRead: true },
      { type: 'reminder', title: 'Maintenance Due', message: `Court C at ${venues[0].name} is due for surface maintenance. Schedule it to avoid disruptions.`, isRead: false }
    ];
    for (const n of owner1Notifs) {
      notifs.push(await Notification.create({ user: owner1._id, ...n, metadata: {} }));
    }

    // Admin: 6 notifications
    const adminNotifs = [
      { type: 'system', title: 'Daily Report', message: `Yesterday: 47 bookings, 3 cancellations, ₹21,500 revenue. 2 new user signups.`, isRead: false },
      { type: 'system', title: 'Flagged Review', message: `A review on ${venues[3].name} has been flagged by ${player2.name}. Please review and moderate.`, isRead: false },
      { type: 'system', title: 'New Venue Registered', message: `${owners[2].name} registered a new venue "${venues[4].name}" in Bangalore. Pending verification.`, isRead: true },
      { type: 'system', title: 'High Traffic Alert', message: 'Weekend booking volume is 40% above normal. Consider monitoring server performance.', isRead: true },
      { type: 'system', title: 'User Complaint', message: `Player ${player3.name} reported an issue with payment processing. Ticket #1042 created.`, isRead: false },
      { type: 'system', title: 'Platform Update', message: 'CourtSync v1.2.0 deployed successfully. New features: recurring bookings, split payments.', isRead: true }
    ];
    for (const n of adminNotifs) {
      notifs.push(await Notification.create({ user: admin._id, ...n, metadata: {} }));
    }

    // Random notifications for other players
    for (let i = 0; i < 40; i++) {
      const player = pick(players.slice(3));
      const type = pick(['booking_confirmed', 'payment_success', 'reminder', 'system']);
      notifs.push(await Notification.create({
        user: player._id,
        type,
        title: type === 'booking_confirmed' ? 'Booking Confirmed' :
               type === 'payment_success' ? 'Payment Successful' :
               type === 'reminder' ? 'Upcoming Booking' : 'Welcome!',
        message: `Hi ${player.name}, ${type.replace(/_/g, ' ')} notification.`,
        isRead: Math.random() > 0.4,
        metadata: {}
      }));
    }
    console.log(`✓ Created ${notifs.length} notifications (player1: 12, owner1: 8, admin: 6)`);

    // ═══════════════════════════════════════════════════════
    // MOCK EMAILS — realistic, tied to test account actions
    // ═══════════════════════════════════════════════════════
    const emails = [];

    // Welcome emails for test accounts
    for (const u of [admin, ...owners, player1, player2, player3]) {
      emails.push(await MockEmail.create({
        to: u.email,
        subject: 'Welcome to CourtSync! 🏸',
        body: `Hi ${u.name},\n\nWelcome to CourtSync! We're excited to have you on board.\n\nExplore venues near you, book your favorite courts, and start playing today.\n\nBest,\nThe CourtSync Team`,
        type: 'welcome'
      }));
    }

    // Booking confirmation emails for player1
    for (let i = 0; i < 5; i++) {
      const booking = bookings[i];
      if (!booking) continue;
      const venue = venues.find(v => v._id.toString() === booking.venue.toString());
      emails.push(await MockEmail.create({
        to: player1.email,
        subject: `Booking Confirmed — ${venue?.name || 'Venue'}`,
        body: `Hi ${player1.name},\n\nYour booking has been confirmed!\n\n📍 Venue: ${venue?.name}\n📅 Date: ${booking.bookingDate}\n⏰ Time: ${booking.startTime} - ${booking.endTime}\n💰 Amount: ₹${booking.totalAmount}\n\nSee you on the court!\n\n— CourtSync`,
        type: 'booking_confirmation',
        metadata: { bookingId: booking._id }
      }));
    }

    // Payment receipt emails
    for (let i = 0; i < 3; i++) {
      const payment = payments[i];
      if (!payment) continue;
      emails.push(await MockEmail.create({
        to: player1.email,
        subject: `Payment Receipt — ₹${payment.amount}`,
        body: `Hi ${player1.name},\n\nPayment confirmation:\n\n💳 Amount: ₹${payment.amount}\n📝 Order ID: ${payment.gatewayOrderId}\n✅ Status: Completed\n📅 Date: ${new Date().toLocaleDateString()}\n\nThank you for your payment!\n\n— CourtSync`,
        type: 'payment_receipt',
        metadata: { paymentId: payment._id }
      }));
    }

    // Cancellation email
    const cancelledBooking = bookings.find(b => b.status === 'cancelled' && b.user.toString() === player1._id.toString());
    if (cancelledBooking) {
      const cVenue = venues.find(v => v._id.toString() === cancelledBooking.venue.toString());
      emails.push(await MockEmail.create({
        to: player1.email,
        subject: `Booking Cancelled — ${cVenue?.name}`,
        body: `Hi ${player1.name},\n\nYour booking has been cancelled.\n\n📍 Venue: ${cVenue?.name}\n📅 Date: ${cancelledBooking.bookingDate}\n💰 Refund: ₹${cancelledBooking.totalAmount} (100%)\n\nThe refund will be processed within 3-5 business days.\n\n— CourtSync`,
        type: 'booking_cancellation',
        metadata: { bookingId: cancelledBooking._id }
      }));
    }

    // Split payment invite
    if (splitPayments.length > 0) {
      emails.push(await MockEmail.create({
        to: player2.email,
        subject: 'Split Payment Invite — CourtSync',
        body: `Hi ${player2.name},\n\n${player1.name} invited you to split a booking!\n\n💰 Your share: ₹${splitPayments[0].perPersonAmount}\n⏰ Pay within 30 minutes\n\nOpen CourtSync to complete your payment.\n\n— CourtSync`,
        type: 'split_payment_invite',
        metadata: { splitPaymentId: splitPayments[0]._id }
      }));
    }

    // Reminder emails
    const upcomingBooking = bookings.find(b => b.status === 'confirmed' && b.user.toString() === player1._id.toString());
    if (upcomingBooking) {
      emails.push(await MockEmail.create({
        to: player1.email,
        subject: 'Reminder: Upcoming Booking Tomorrow',
        body: `Hi ${player1.name},\n\nJust a reminder — you have a booking tomorrow!\n\n📅 Date: ${upcomingBooking.bookingDate}\n⏰ Time: ${upcomingBooking.startTime}\n\nDon't forget your racket! 🏸\n\n— CourtSync`,
        type: 'reminder'
      }));
    }

    // Random emails for other users
    for (let i = 0; i < 30; i++) {
      const user = pick(players);
      const type = pick(['welcome', 'booking_confirmation', 'payment_receipt', 'reminder']);
      emails.push(await MockEmail.create({
        to: user.email,
        subject: type === 'welcome' ? 'Welcome to CourtSync!' :
                 type === 'booking_confirmation' ? 'Booking Confirmed' :
                 type === 'payment_receipt' ? 'Payment Receipt' : 'Booking Reminder',
        body: `Hi ${user.name},\n\nThis is a ${type.replace(/_/g, ' ')} email from CourtSync.\n\nThank you for using our platform!\n\n— CourtSync`,
        type
      }));
    }
    console.log(`✓ Created ${emails.length} mock emails`);

    // ═══════════════════════════════════════════════════════
    // HOLIDAYS — current year
    // ═══════════════════════════════════════════════════════
    const year = new Date().getFullYear();
    const holidays = [
      { name: 'Republic Day', date: `${year}-01-26`, multiplier: 2.5 },
      { name: 'Holi', date: `${year}-03-14`, multiplier: 2.5 },
      { name: 'Good Friday', date: `${year}-04-18`, multiplier: 2.0 },
      { name: 'Independence Day', date: `${year}-08-15`, multiplier: 2.5 },
      { name: 'Gandhi Jayanti', date: `${year}-10-02`, multiplier: 2.0 },
      { name: 'Dussehra', date: `${year}-10-12`, multiplier: 2.5 },
      { name: 'Diwali', date: `${year}-10-31`, multiplier: 2.5 },
      { name: 'Christmas', date: `${year}-12-25`, multiplier: 2.5 }
    ];
    await Holiday.insertMany(holidays);
    console.log(`✓ Created ${holidays.length} holidays (${year})`);

    // ═══════════════════════════════════════════════════════
    // SUMMARY
    // ═══════════════════════════════════════════════════════
    console.log('\n════════════════════════════════════════');
    console.log('  ✅ SEED COMPLETE — ALL MODELS POPULATED');
    console.log('════════════════════════════════════════');
    console.log(`  Users:          ${users.length}`);
    console.log(`  Venues:         ${venues.length}`);
    console.log(`  Courts:         ${courts.length}`);
    console.log(`  Slots:          ${createdSlots.length}`);
    console.log(`  Bookings:       ${bookings.length}`);
    console.log(`  Payments:       ${payments.length}`);
    console.log(`  Split Payments: ${splitPayments.length}`);
    console.log(`  Reviews:        ${reviews.length}`);
    console.log(`  Notifications:  ${notifs.length}`);
    console.log(`  Mock Emails:    ${emails.length}`);
    console.log(`  Holidays:       ${holidays.length}`);
    console.log('');
    console.log('  Login credentials:');
    console.log('    Admin:  admin@courtsync.com   / admin123');
    console.log('    Owner:  owner1@courtsync.com  / owner123');
    console.log('    Player: player1@courtsync.com / player123');
    console.log('════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();
