/**
 * Push notification sender using the Expo Push API.
 * Works for Expo-based mobile apps (iOS + Android) without needing Firebase credentials directly.
 * Web push uses the VAPID-based Web Push API when credentials are present.
 *
 * Usage: await sendPushNotification(tokens, { title, body, data })
 */

const https = require('https');
const webpush = require('web-push');
const logger = require('./logger');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

const vapidConfigured = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (vapidConfigured) {
  webpush.setVapidDetails(
    process.env.VAPID_MAILTO || 'mailto:support@smartfoodai.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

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
  if (!tokens || tokens.length === 0) return { sent: 0, failed: 0, invalidTokens: [] };

  const expoTokens = tokens.filter((t) => t.platform === 'expo' && t.token?.startsWith('ExponentPushToken'));
  const webTokens = tokens.filter((t) => t.platform === 'web');

  let sent = 0;
  let failed = 0;
  const invalidTokens = [];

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

      for (let c = 0; c < chunks.length; c++) {
        const chunk = chunks[c];
        const result = await postJSON(EXPO_PUSH_URL, chunk);
        const statuses = result.data || [];
        statuses.forEach((s, i) => {
          if (s.status === 'ok') {
            sent++;
          } else {
            failed++;
            if (s.details?.error === 'DeviceNotRegistered') invalidTokens.push(chunk[i].to);
          }
        });
      }

      logger.info(`[push] Expo notifications sent=${sent} failed=${failed}`, { title });
    } catch (err) {
      logger.error('[push] Expo push failed', { error: err.message });
      failed += expoTokens.length;
    }
  }

  if (webTokens.length > 0) {
    if (!vapidConfigured) {
      logger.warn('[push] Web push tokens present but VAPID keys are not configured — skipping');
      failed += webTokens.length;
    } else {
      const payload = JSON.stringify({ title, body, data });

      const results = await Promise.allSettled(
        webTokens.map((t) => webpush.sendNotification(JSON.parse(t.token), payload))
      );

      results.forEach((result, i) => {
        if (result.status === 'fulfilled') {
          sent++;
        } else {
          failed++;
          // 404/410 means the browser subscription has expired or been revoked
          const statusCode = result.reason?.statusCode;
          if (statusCode === 404 || statusCode === 410) invalidTokens.push(webTokens[i].token);
          else logger.error('[push] Web push failed', { error: result.reason?.message });
        }
      });

      logger.info(`[push] Web push notifications sent=${results.filter((r) => r.status === 'fulfilled').length}`, { title });
    }
  }

  return { sent, failed, invalidTokens };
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
  const result = await sendPushNotification(allTokens, notification);

  // Prune tokens the push services reported as expired/revoked
  if (result.invalidTokens?.length) {
    await User.updateMany(
      { _id: { $in: userIds } },
      { $pull: { pushTokens: { token: { $in: result.invalidTokens } } } }
    );
  }

  return result;
};

module.exports = sendPushNotification;
