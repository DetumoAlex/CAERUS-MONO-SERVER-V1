// Load environment variables from .env file
require('dotenv').config();

// Import core dependencies
const express = require('express')
const helmet = require('helmet');
const passport = require('./config/passport');
const cors = require('cors');

// Import custom middlewares
// const logger = require('./middlewares/logger.middleware');
// const errorHandler = require('./middlewares/error.middleware');
// const notFound = require('./middlewares/notFound.middleware');
// const limiter = require('./middlewares/rateLimiter.middleware');

// Import your routes
const authRoutes = require('./routes/auth.routes');
const propertyRoutes = require('./routes/property.routes');
const investmentRoutes = require('./routes/investment.routes');
const transactionRoutes = require('./routes/transaction.routes');
const webhookRoutes = require('./routes/webhook.routes');

// Initialize Express app
const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || '*', // Allow any origin or your frontend URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));


// Apply middlewares
app.use(helmet({
  contentSecurityPolicy: false,
}));
app.use(passport.initialize());
// app.use(limiter);
app.use(express.json());
// app.use(logger);


// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/properties', propertyRoutes);
app.use('/api/v1/investments', investmentRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/webhook', webhookRoutes);
app.use('/api/v1/blogs', require('./routes/blog.route'));
app.use('/api/v1/appointments', require('./routes/appointment.route'));


// Health check
app.get('/auth-health', (req, res) => {
  res.status(200).json({
    status: '✅ OK',
    message: '🔐 Auth-service is healthy and running smoothly!',
    uptime: `${process.uptime().toFixed(0)} seconds`,
    timestamp: new Date().toISOString(),
  });
});

// Handle 404 for unmatched routes
// app.use(notFound);

// Global error handler middleware
// app.use(errorHandler);

// Export the configured app
module.exports = app;
