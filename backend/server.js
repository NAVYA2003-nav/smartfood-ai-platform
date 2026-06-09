require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');

const { initSentry } = require('./config/sentry');
const app = require('./app');
const connectDB = require('./config/db');
const ensureAdmin = require('./utils/ensureAdmin');
const Delivery = require('./models/Delivery');

// Sentry must init before any other code runs so it captures startup errors
initSentry();

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? process.env.CLIENT_URL
      : (origin, cb) => {
          if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
          cb(new Error(`CORS blocked: ${origin}`));
        },
    credentials: true,
  },
});

// Make io accessible to controllers via req.app.get('io')
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Clients join a room named after their own user id right after connecting,
  // so the server can target real-time events at a specific user with
  // `io.to(userId).emit(...)` (used for donation/recommendation/delivery
  // notifications across the NGO, donor and volunteer dashboards).
  socket.on('join', (userId) => {
    if (typeof userId === 'string' && userId.trim()) {
      socket.join(userId);
    }
  });

  // Volunteers ping their live GPS position roughly every 10s while delivering
  // (see frontend's useVolunteerLocation hook). We persist it on the Delivery
  // doc — liveLocation is GeoJSON with a 2dsphere index, already scaffolded in
  // Module 1 — and broadcast it the same way 'donation:new' is broadcast
  // (global io.emit), so the NGO dashboard, donor tracking view and any future
  // Admin dashboard can all subscribe without a dedicated room convention.
  socket.on('volunteer:location_update', async ({ deliveryId, volunteerId, latitude, longitude }) => {
    if (!deliveryId || !volunteerId || typeof latitude !== 'number' || typeof longitude !== 'number') return;

    try {
      const timestamp = new Date();
      const delivery = await Delivery.findOneAndUpdate(
        { _id: deliveryId, volunteer: volunteerId, status: { $in: ['assigned', 'picked_up', 'on_the_way'] } },
        { liveLocation: { type: 'Point', coordinates: [longitude, latitude] }, lastLocationUpdate: timestamp },
        { new: true }
      ).select('donation');
      if (!delivery) return;

      io.emit('volunteer:location_update', {
        deliveryId: delivery._id,
        donationId: delivery.donation,
        volunteerId,
        latitude,
        longitude,
        timestamp,
      });
    } catch (err) {
      console.error('volunteer:location_update error:', err.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

async function setupRedisAdapter(ioServer) {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return;
  try {
    const { createAdapter } = require('@socket.io/redis-adapter');
    const Redis = require('ioredis');
    const pub = new Redis(redisUrl, { lazyConnect: true, maxRetriesPerRequest: 1, enableReadyCheck: false });
    const sub = pub.duplicate();
    await Promise.all([pub.connect(), sub.connect()]);
    ioServer.adapter(createAdapter(pub, sub));
    console.log('✅ Socket.io Redis adapter active');
    pub.on('error', (e) => console.warn('Redis pub error:', e.message));
    sub.on('error', (e) => console.warn('Redis sub error:', e.message));
  } catch (err) {
    console.warn('⚠️  Redis unavailable — using in-memory adapter:', err.message);
  }
}

const start = async () => {
  try {
    await connectDB();
    await ensureAdmin();
    await setupRedisAdapter(io);

    server.listen(PORT, () => {
      console.log(`SmartFood AI API listening on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  server.close(() => process.exit(1));
});

start();
