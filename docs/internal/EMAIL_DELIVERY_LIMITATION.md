# Known limitation: outbound email on the live Render deployment

**Status:** confirmed, unresolved on the free tier. Login no longer depends on it (see below).

## What's broken

Render's free-tier web services have no outbound route for SMTP. Every attempt to send mail via
Gmail SMTP from the deployed backend fails:

- Port 587 (STARTTLS): connects but times out mid-handshake.
- Port 465 (implicit TLS): same — times out.
- Root cause is **not** DNS/IPv6 (that was a real secondary bug, fixed separately — see the
  `dns.resolve4` + explicit IPv4 connect in `backend/utils/sendEmail.js`) — after fixing IPv4
  resolution, connections to the correct IPv4 address on both ports still time out, consistent
  with Render blocking outbound SMTP traffic on the free plan for anti-abuse reasons.

## Impact

- `POST /api/auth/register`, `/forgot-password`, and `/resend-verification` all respond
  immediately (fixed — they used to hang for minutes waiting on the doomed SMTP connection; see
  git history for that fix). The account/token/DB side of each flow works correctly.
- The actual verification/reset **emails never arrive**, because delivery silently fails after
  retries (by design — these sends are fire-and-forget so they never block the response).
- `login()` in `authController.js` **does not** require `isEmailVerified` — that check was
  removed specifically because of this limitation. Without removing it, no self-registered user
  could ever log in (nothing would ever verify their email). `isEmailVerified` is still tracked
  on the user and still set to `true` by the `/verify-email/:token` flow, in case a working
  mailer is wired in later.

## How to actually fix this (not done here — needs a new account)

Swap `backend/utils/sendEmail.js` from SMTP to an HTTP-based transactional email API (Resend,
Brevo API, SendGrid API, etc.) — those go over HTTPS (443), which Render does not block. Requires
signing up for one of those services and providing an API key; out of scope for this pass since
it needs a new third-party account.

## If deploying on a paid Render plan

Render's paid plans reportedly do allow outbound SMTP. If/when this project moves off the free
tier, re-enabling the `isEmailVerified` check in `login()` is safe and recommended.
