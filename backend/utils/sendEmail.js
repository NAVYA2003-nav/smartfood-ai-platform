const nodemailer = require('nodemailer');

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null; // Email not configured — caller should handle gracefully
  }

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
};

/**
 * Sends an email. If SMTP is not configured (e.g. local dev without credentials),
 * logs the message to the console instead of throwing, so auth flows remain testable.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();

  if (!transporter) {
    console.warn('[sendEmail] SMTP not configured — logging email instead of sending.');
    console.warn(`[sendEmail] To: ${to} | Subject: ${subject}\n${text || html}`);
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"SmartFood AI" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
    text,
  });

  return { delivered: true };
};

module.exports = sendEmail;
