const Sentry = require('@sentry/node');

let initialized = false;

function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn || initialized) return;
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
    // Attach user info to events automatically
    beforeSend(event) {
      return event;
    },
  });
  initialized = true;
  console.log('✅ Sentry initialized');
}

// Call after all routes are registered
function setupSentryErrorHandler(app) {
  if (!initialized) return;
  Sentry.setupExpressErrorHandler(app);
}

module.exports = { initSentry, setupSentryErrorHandler, Sentry };
