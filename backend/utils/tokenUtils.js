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

// "Remember me" controls both the JWT's own expiry and whether the refresh
// cookie survives a browser restart (see setAuthCookies) — unchecked sessions
// get a short-lived token as defense in depth even if the session cookie is
// somehow persisted by the browser.
const signRefreshToken = (user, { rememberMe = false } = {}) =>
  jwt.sign(
    { id: user._id.toString(), tokenType: 'refresh', rememberMe, jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: rememberMe ? (process.env.JWT_REFRESH_EXPIRES_IN || '30d') : '1d' }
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

const setAuthCookies = (res, { accessToken, refreshToken, rememberMe = false }) => {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieBaseOptions(),
    maxAge: msFromDuration(process.env.JWT_EXPIRES_IN || '15m'),
  });
  // rememberMe=false: no maxAge → a browser session cookie that's discarded
  // when the browser closes, on top of the shorter 1d token expiry above.
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieBaseOptions(),
    ...(rememberMe ? { maxAge: msFromDuration(process.env.JWT_REFRESH_EXPIRES_IN || '30d') } : {}),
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
