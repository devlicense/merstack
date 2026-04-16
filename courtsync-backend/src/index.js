require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const { connectDB } = require('./config/db');
const { connectRedis } = require('./config/redis');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));

// SSE clients store
app.locals.sseClients = new Map();

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/venues', require('./routes/venue.routes'));
app.use('/api/courts', require('./routes/court.routes'));
app.use('/api/slots', require('./routes/slot.routes'));
app.use('/api/bookings', require('./routes/booking.routes'));
app.use('/api/payments', require('./routes/payment.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/wallet', require('./routes/wallet.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/search', require('./routes/search.routes'));
app.use('/api/analytics', require('./routes/analytics.routes'));
app.use('/api/mock', require('./routes/mock.routes'));
app.use('/api/onboarding', require('./routes/onboarding.routes'));
app.use('/api/export', require('./routes/export.routes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
const { errorHandler } = require('./middleware/errorHandler');
app.use(errorHandler);

// Start server
const start = async () => {
  await connectDB();
  await connectRedis();
  app.listen(PORT, () => {
    console.log(`🏸 CourtSync API running on port ${PORT}`);
  });
};

start().catch(console.error);

module.exports = app;
