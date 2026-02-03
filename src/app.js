// Load environment variables from .env file
require('dotenv').config();

// Import core dependencies
const express = require('express')
const session = require('express-session');
const helmet = require('helmet');
const passport = require('./config/passport');
const http = require('http');
const { initSocket } = require('./utils/socket');
const cors = require('cors');

// Import your routes
const authRoutes = require('./routes/auth.routes');
const propertyRoutes = require('./routes/property.routes');
const investmentRoutes = require('./routes/investment.routes');
const transactionRoutes = require('./routes/transaction.routes');
const webhookRoutes = require('./routes/webhook.routes');
const watchlistRoutes = require('./routes/watchlist.routes');
const cartRoutes = require('./routes/cart.routes');

// Initialize Express app
const app = express();
const server = http.createServer(app);

const io = initSocket(server);
global.io = io;
app.set('io', io);
// Enable CORS

app.use(cors({
  origin: process.env.CLIENT_URL || 'https://localhost:5173', // Allow any origin or your frontend URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));


// Apply middlewares
app.use(helmet({
  contentSecurityPolicy: false,
}));
app.use(passport.initialize());
app.use(express.json());


app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // true in production (HTTPS)
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
}));

// ✅ Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/properties', propertyRoutes);
app.use('/api/v1/investments', investmentRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/webhook', webhookRoutes);
app.use('/api/v1/blogs', require('./routes/blog.route'));
app.use('/api/v1/appointments', require('./routes/appointment.route'));
app.use('/api/v1/contacts', require('./routes/contact.routes'));
app.use('/api/v1/messages', require('./routes/message.routes'));
app.use('/api/v1/watchlist', watchlistRoutes);
app.use('/api/v1/cart', cartRoutes);



// Health check
app.get('/auth-health', (req, res) => {
  res.status(200).json({
    status: '✅ OK',
    message: '🔐 Auth-service is healthy and running smoothly!',
    uptime: `${process.uptime().toFixed(0)} seconds`,
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Handle 404 for unmatched routes
// app.use(notFound);

// Global error handler middleware
// app.use(errorHandler);

// Export the configured app
module.exports = app;
