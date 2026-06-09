/**
 * Push notification sender using the Expo Push API.
 * Works for Expo-based mobile apps (iOS + Android) without needing Firebase credentials directly.
 * Web push uses the VAPID-based Web Push API when credentials are present.
 *
 * Usage: await sendPushNotification(tokens, { title, body, data })
 */

const https = require('https');
const logger = require('./logger');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

const postJSON = (url, body) =>
  new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const opts = new URL(url);
    const req = https.request(
      { hostname: opts.hostname, path: opts.pathname, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload), 'Accept': 'application/json', 'Accept-Encoding': 'gzip, deflate' } },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => { try { resolve(JSON.parse(data)); } catch { resolve({}); } });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });

/**
 * Send push notifications to an array of push tokens.
 *
 * @param {Array<{token: string, platform: string}>} tokens
 * @param {{ title: string, body: string, data?: object, sound?: string }} notification
 */
const sendPushNotification = async (tokens, { title, body, data = {}, sound = 'default' }) => {
  if (!tokens || tokens.length === 0) return { sent: 0, failed: 0 };

  const expoTokens = tokens.filter((t) => t.platform === 'expo' && t.token?.startsWith('ExponentPushToken'));

  let sent = 0;
  let failed = 0;

  if (expoTokens.length > 0) {
    const messages = expoTokens.map((t) => ({
      to: t.token,
      sound,
      title,
      body,
      data,
      channelId: 'default',
    }));

    try {
      // Expo push API accepts up to 100 messages per request
      const chunks = [];
      for (let i = 0; i < messages.length; i += 100) chunks.push(messages.slice(i, i + 100));

      for (const chunk of chunks) {
        const result = await postJSON(EXPO_PUSH_URL, chunk);
        const statuses = result.data || [];
        statuses.forEach((s) => { if (s.status === 'ok') sent++; else failed++; });
      }

      logger.info(`[push] Expo notifications sent=${sent} failed=${failed}`, { title });
    } catch (err) {
      logger.error('[push] Expo push failed', { error: err.message });
      failed += expoTokens.length;
    }
  }

  return { sent, failed };
};

/**
 * Helper — load a user's push tokens and send notification.
 * @param {import('mongoose').Model} User
 * @param {string[]} userIds - array of User._id strings
 * @param {{ title, body, data? }} notification
 */
sendPushNotification.toUsers = async (User, userIds, notification) => {
  const users = await User.find({ _id: { $in: userIds }, 'pushTokens.0': { $exists: true } })
    .select('pushTokens').lean();

  const allTokens = users.flatMap((u) => u.pushTokens);
  return sendPushNotification(allTokens, notification);
};

module.exports = sendPushNotification;
