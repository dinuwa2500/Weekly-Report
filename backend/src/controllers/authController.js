const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Generate a JWT token for the user.
 * @param {string} id - The User ID to sign in the payload.
 * @returns {string} Signed JWT token.
 */
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Helper to generate a token, configure security options, attach cookie and send json response.
 */
const sendTokenResponse = (user, statusCode, req, res) => {
  const token = signToken(user._id);

  // Determine cookie lifespan (defaults to 7 days)
  const cookieExpiryDays = parseInt(process.env.JWT_COOKIE_EXPIRES_IN, 10) || 7;
  const cookieOptions = {
    expires: new Date(Date.now() + cookieExpiryDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
    // Require HTTPS connection in production
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };

  res.cookie('token', token, cookieOptions);

  // Strip password hash from response JSON
  user.password = undefined;

  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user,
    },
  });
};

/**
 * Handle user registration.
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const error = new Error('Email is already registered.');
      error.statusCode = 400; // Bad Request
      return next(error);
    }

    // Save user. Pre-save Mongoose hook handles password hashing automatically.
    const newUser = await User.create({
      name,
      email,
      password,
      role,
    });

    sendTokenResponse(newUser, 201, req, res);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle user login.
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Fetch user by email and explicitly select the hashed password field (which is select: false by default)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      const error = new Error('Incorrect email or password.');
      error.statusCode = 401; // Unauthorized
      return next(error);
    }

    // 2. Validate password via User schema method helper
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      const error = new Error('Incorrect email or password.');
      error.statusCode = 401; // Unauthorized
      return next(error);
    }

    // 3. Complete auth process and send token response
    sendTokenResponse(user, 200, req, res);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle user logout.
 */
exports.logout = (req, res) => {
  // Overwrite token cookie with short lifespan and dummy text
  res.cookie('token', 'loggedout', {
    expires: new Date(Date.now() + 5 * 1000), // Expire in 5 seconds
    httpOnly: true,
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  res.status(200).json({
    status: 'success',
    message: 'User logged out successfully.',
  });
};

/**
 * Get current logged in user (requires protect middleware).
 */
exports.getMe = async (req, res, next) => {
  try {
    // req.user is already populated by protect middleware
    res.status(200).json({
      status: 'success',
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all registered users (Manager only).
 */
exports.getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ name: 1 });
    res.status(200).json({
      status: 'success',
      results: users.length,
      data: {
        users,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get team members for lookup selection dropdowns.
 */
exports.getTeamMembers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('name role').sort({ name: 1 });
    res.status(200).json({
      status: 'success',
      data: {
        users,
      },
    });
  } catch (error) {
    next(error);
  }
};

