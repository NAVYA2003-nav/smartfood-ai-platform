const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const ACCESS_COOKIE = 'sf_access_token';
const REFRESH_COOKIE = 'sf_refresh_token';

// jti guarantees every issued token is unique (even when signed within the same
// second with identical claims, JWTs would otherwise be byte-identical strings,
// which breaks refresh-token rotation/revocation tracking).
const signAccessToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role, jti: crypto.randomUUID() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

const signRefreshToken = (user) =>
  jwt.sign(
    { id: user._id.toString(), tokenType: 'refresh', jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_SECRET);
const verifyRefreshToken = (token) => jwt.verify(token, process.env.JWT_REFRESH_SECRET);

const msFromDuration = (duration) => {
  // Supports values like '15m', '7d', '1h', or a plain number of seconds
  if (typeof duration === 'number') return duration * 1000;
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/.exec(String(duration).trim());
  if (!match) return 15 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2] || 's';
  const unitMs = { ms: 1, s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return value * unitMs[unit];
};

const cookieBaseOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
});

const setAuthCookies = (res, { accessToken, refreshToken }) => {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieBaseOptions(),
    maxAge: msFromDuration(process.env.JWT_EXPIRES_IN || '15m'),
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieBaseOptions(),
    maxAge: msFromDuration(process.env.JWT_REFRESH_EXPIRES_IN || '7d'),
  });
};

const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE, cookieBaseOptions());
  res.clearCookie(REFRESH_COOKIE, cookieBaseOptions());
};

module.exports = {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  signAccessToken,
  signRefreshToken,
  hashToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};
