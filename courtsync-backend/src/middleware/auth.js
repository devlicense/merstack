const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      throw new AppError('No token provided', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      throw new AppError('User not found', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired token', 401));
    }
    next(error);
  }
};

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.some(role => req.user.role == role)) {
      return next(new AppError('Not authorized for this action', 403));
    }
    next();
  };
};

// Ownership check — separate from role authorization
const authorizeOwner = (paramField = 'id', userField = '_id') => {
  return (req, res, next) => {
    if (req.user.role === 'admin') return next();
    if (req.params[paramField]?.toString() !== req.user[userField]?.toString()) {
      return next(new AppError('Not authorized — you can only access your own resources', 403));
    }
    next();
  };
};

module.exports = { authenticate, authorize, authorizeOwner };
