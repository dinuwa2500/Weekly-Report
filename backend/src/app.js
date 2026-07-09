const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { ZodError } = require('zod');
const authRoutes = require('./routes/authRoutes');
const reportRoutes = require('./routes/reportRoutes');
const projectRoutes = require('./routes/projectRoutes');
const aiRoutes = require('./routes/aiRoutes');

// Load env variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Security Middleware (HTTP Headers)
app.use(helmet());

// CORS Middleware Configuration
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  })
);

// Body Parsers & Cookies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/ai', aiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Weekly Report Generator Server is healthy and running.',
    timestamp: new Date().toISOString(),
    uptime: `${process.uptime().toFixed(2)} seconds`,
  });
});

// Wildcard route handler (404)
app.use('*', (req, res, next) => {
  const error = new Error(`Route ${req.originalUrl} not found`);
  error.statusCode = 404;
  next(error);
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('Global Error Boundary Caught:', {
    message: err.message,
    stack: err.stack,
    name: err.name,
    code: err.code,
  });

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = null;

  // Standardize Zod validation errors
  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Request validation failed';
    errors = err.errors.map((issue) => ({
      field: issue.path.join('.').replace(/^body\./, ''), // strip top level body wrapper from schema path
      message: issue.message,
    }));
  }
  // Standardize Mongoose schema validation errors
  else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    errors = Object.values(err.errors).map((el) => ({
      field: el.path,
      message: el.message,
    }));
  }
  // Standardize Mongoose CastError (e.g. invalid ObjectId format)
  else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid parameter structure for field '${err.path}': ${err.value}`;
  }
  // Standardize MongoDB duplicate key error (code 11000)
  else if (err.code === 11000) {
    statusCode = 409;
    const fieldName = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Conflict: A document with that '${fieldName}' already exists.`;
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Start Express listening if not in test environment
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Express server listening in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

module.exports = app;
