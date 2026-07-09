const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Middleware to protect routes. Verifies the incoming JWT token, checks
 * if the user still exists in the system, and attaches the user context to the request.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Extract token from Authorization header or HTTP cookies
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // 2. Check if token exists
    if (!token) {
      const error = new Error('You are not logged in. Please log in to gain access.');
      error.statusCode = 401;
      return next(error);
    }

    // 3. Verify token validity
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      const error = new Error('Invalid or expired authentication token. Please log in again.');
      error.statusCode = 401;
      return next(error);
    }

    // 4. Verify user exists in the database
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      const error = new Error('The user belonging to this token no longer exists.');
      error.statusCode = 401;
      return next(error);
    }

    // 5. Success: Attach user object to the request context
    req.user = currentUser;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to restrict access based on user roles.
 * Expects the 'protect' middleware to have already run and attached req.user.
 * 
 * @param {...string} roles - The allowed user roles (e.g. 'manager', 'team_member')
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error('You do not have permission to perform this action.');
      error.statusCode = 403; // Forbidden
      return next(error);
    }
    next();
  };
};

module.exports = {
  protect,
  restrictTo,
};
