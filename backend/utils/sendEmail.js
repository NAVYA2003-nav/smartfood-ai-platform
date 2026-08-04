const nodemailer = require('nodemailer');
const logger = require('./logger');

// Support both EMAIL_* (preferred) and legacy SMTP_* env var naming
const cfg = () => ({
  host: process.env.EMAIL_HOST || process.env.SMTP_HOST,
  port: Number(process.env.EMAIL_PORT || process.env.SMTP_PORT) || 587,
  user: process.env.EMAIL_USER || process.env.SMTP_USER,
  pass: process.env.EMAIL_PASS || process.env.SMTP_PASS,
  from: process.env.EMAIL_FROM,
});

let _transporter = null;

const getTransporter = () => {
  if (_transporter) return _transporter;
  const { host, port, user, pass } = cfg();
  if (!host || !user || !pass) return null;

  _transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    // Some PaaS hosts (e.g. Render) resolve smtp.gmail.com to an IPv6 address
    // they have no outbound route to (ENETUNREACH) — force IPv4.
    family: 4,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  return _transporter;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Send an email with automatic retry (3 attempts, exponential backoff).
 * Falls back to console log in development when SMTP is not configured.
 *
 * @param {{ to, subject, html, text, type? }} opts
 * @returns {{ delivered: boolean, messageId?: string, reason?: string }}
 */
const sendEmail = async ({ to, subject, html, text, type = 'email' }, retries = 3) => {
  const transporter = getTransporter();
  const { user, from } = cfg();

  if (!transporter) {
    logger.warn(`[email] SMTP not configured — skipped ${type} to ${to}`);
    if (process.env.NODE_ENV !== 'production') {
      logger.debug(`[email] Subject: ${subject}\n${text || '(html only)'}`);
    }
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  const fromAddr = from || `"SmartFood AI" <${user}>`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const info = await transporter.sendMail({ from: fromAddr, to, subject, html, text });
      logger.info(`[email] Sent (${type})`, { to, subject, messageId: info.messageId, attempt });
      return { delivered: true, messageId: info.messageId };
    } catch (err) {
      logger.warn(`[email] Attempt ${attempt}/${retries} failed (${type})`, { to, error: err.message });
      if (attempt < retries) await sleep(1000 * 2 ** (attempt - 1)); // 1s → 2s → 4s
      else {
        logger.error(`[email] All retries exhausted (${type})`, { to, error: err.message });
        return { delivered: false, reason: 'send_failed', error: err.message };
      }
    }
  }
};

module.exports = sendEmail;
