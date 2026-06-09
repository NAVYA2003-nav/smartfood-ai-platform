// Structured application logger (Winston).
// HTTP request logging is handled separately by Morgan → logger.http().

const { createLogger, format, transports } = require('winston');

const { combine, timestamp, errors, json, colorize, simple } = format;

const isProd = process.env.NODE_ENV === 'production';

const logger = createLogger({
  level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    json()
  ),
  transports: [
    new transports.Console({
      format: isProd
        ? combine(timestamp(), json())
        : combine(colorize(), simple()),
    }),
  ],
  exitOnError: false,
});

module.exports = logger;
