const path = require('path');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const compression = require('compression');
const logger = require('./utils/logger');

const { notFound, errorHandler } = require('./middleware/errorHandler');
const { setupSentryErrorHandler } = require('./config/sentry');
const { razorpayWebhook } = require('./controllers/paymentController');
const authRoutes = require('./routes/authRoutes');
const donationRoutes = require('./routes/donationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const ngoRoutes = require('./routes/ngoRoutes');
const volunteerRoutes = require('./routes/volunteerRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');
const statsRoutes = require('./routes/statsRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const chatRoutes = require('./routes/chatRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const importRoutes = require('./routes/importRoutes');
const pushRoutes = require('./routes/pushRoutes');
const downloadRoutes = require('./routes/downloadRoutes');
const rewardsRoutes = require('./routes/rewardsRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');
const qrRoutes = require('./routes/qrRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const searchRoutes = require('./routes/searchRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const donorRoutes = require('./routes/donorRoutes');
const recurringDonationRoutes = require('./routes/recurringDonationRoutes');

const app = express();

// Razorpay webhook — registered BEFORE express.json() so the raw Buffer body is
// intact for HMAC-SHA256 signature verification (Razorpay signs the raw request body).
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), razorpayWebhook);

// Behind a proxy (Render/Vercel) — needed for correct rate-limit / secure cookies
app.set('trust proxy', 1);

// Gzip compression for all responses
app.use(compression());

// HTTP request logging (morgan → winston)
const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat, { stream: { write: (msg) => logger.http(msg.trim()) } }));

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS — in dev accept any localhost port; in production use CLIENT_URL
const allowedOrigin =
  process.env.NODE_ENV === 'production'
    ? process.env.CLIENT_URL
    : (origin, cb) => {
        // Allow any localhost/127.0.0.1 origin in development
        if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return cb(null, true);
        }
        cb(new Error(`CORS blocked: ${origin}`));
      };

app.use(cors({ origin: allowedOrigin, credentials: true }));

// Body & cookie parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Sanitize against NoSQL injection & XSS
app.use(mongoSanitize());
app.use(xss());

// Serve uploaded donation images (local-fallback only — Cloudinary-hosted
// images are served from the CDN with their own cache headers)
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d', immutable: true }));

// Global rate limiter (general API traffic). Admin dashboard traffic is exempted
// here and given its own, higher ceiling below — the admin UI polls several
// endpoints (System Health, Command Center) every 10s and loads many more
// data-heavy panels per page than other roles, so it was exhausting this budget
// within minutes and causing widgets to fail with 429s.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
  skip: (req) => req.originalUrl.startsWith('/api/admin'),
});
app.use('/api', apiLimiter);

const adminApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api/admin', adminApiLimiter);

// Root route — friendly landing for developers hitting the bare server URL
app.get('/', (_req, res) => {
  res.json({
    name: 'SmartFood AI API',
    status: 'Running',
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    api: '/api',
    health: '/api/health',
    docs: null,
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'SmartFood AI API is running', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ngo', ngoRoutes);
app.use('/api/volunteer', volunteerRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/admin/import', importRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/download', downloadRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/donor/favorites', favoriteRoutes);
app.use('/api/donor', donorRoutes);
app.use('/api/donation-schedules', recurringDonationRoutes);

// Sentry error handler — must be before custom errorHandler, after all routes
setupSentryErrorHandler(app);

// Note: /api/payments/webhook is registered at the top of this file (before express.json)
// to preserve the raw body for Razorpay HMAC signature verification.

// 404 + error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
