const BASE_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const BRAND = '#E23744';
const BRAND_DARK = '#B91C1C';
const ORANGE = '#FF6B35';
const TEXT = '#1E293B';
const MUTED = '#64748B';
const BG = '#F1F5F9';
const CARD = '#FFFFFF';
const BORDER = '#E2E8F0';

const wrap = ({ preheader, body }) => `<!DOCTYPE html>
<html lang="en" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:${BG};color:${TEXT};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
  a{color:${BRAND};text-decoration:none}
  img{border:0;max-width:100%}
  @media only screen and (max-width:600px){
    .wrap{padding:12px!important}
    .card{padding:28px 20px!important;border-radius:16px!important}
    .hero-title{font-size:22px!important}
  }
</style>
</head>
<body style="background:${BG};margin:0;padding:0">
<div style="display:none;max-height:0;overflow:hidden;color:transparent;font-size:1px">${preheader} &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${BG}">
<tr><td align="center" class="wrap" style="padding:32px 16px">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px">

  <!-- Header -->
  <tr><td style="padding-bottom:24px;text-align:center">
    <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto">
      <tr><td style="background:linear-gradient(135deg,${BRAND},${ORANGE});border-radius:16px;padding:12px 22px">
        <span style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.5px">🍱 SmartFood AI</span>
      </td></tr>
    </table>
  </td></tr>

  <!-- Card -->
  <tr><td class="card" style="background:${CARD};border-radius:20px;padding:40px 36px;box-shadow:0 4px 32px rgba(0,0,0,0.08)">
    ${body}
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding-top:24px;text-align:center">
    <p style="font-size:12px;color:${MUTED};line-height:1.7">
      © ${new Date().getFullYear()} SmartFood AI &middot; Reducing food waste, fighting hunger across India<br>
      <a href="${BASE_URL}" style="color:${BRAND}">Visit SmartFood AI</a>
      &nbsp;&middot;&nbsp;
      <a href="mailto:support@smartfoodai.com" style="color:${MUTED}">Contact Support</a>
    </p>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

const btn = (url, label, secondary = false) =>
  `<table cellpadding="0" cellspacing="0" role="presentation" style="margin:28px auto 0">
    <tr><td style="background:${secondary ? 'transparent' : `linear-gradient(135deg,${BRAND},${ORANGE})`};${secondary ? `border:2px solid ${BRAND}` : ''};border-radius:12px">
      <a href="${url}" style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:${secondary ? BRAND : '#fff'};text-decoration:none;letter-spacing:0.1px">${label}</a>
    </td></tr>
  </table>`;

const fallback = (url) =>
  `<p style="margin-top:20px;font-size:12px;color:${MUTED};text-align:center">
    Or paste this URL into your browser:<br>
    <a href="${url}" style="color:${BRAND};word-break:break-all;font-size:11px">${url}</a>
  </p>`;

const badge = (text, color = BRAND) =>
  `<div style="text-align:center;margin-bottom:24px">
    <span style="display:inline-block;background:${color}14;color:${color};font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:5px 14px;border-radius:100px;border:1px solid ${color}28">${text}</span>
  </div>`;

const divider = () => `<hr style="border:none;border-top:1px solid ${BORDER};margin:28px 0">`;

const h1 = (t) => `<h1 class="hero-title" style="font-size:26px;font-weight:800;color:${TEXT};margin-bottom:6px;line-height:1.25;letter-spacing:-0.5px">${t}</h1>`;

const p = (t, mt = '16px') => `<p style="font-size:15px;color:${TEXT};line-height:1.7;margin-top:${mt}">${t}</p>`;

const muted = (t) => `<p style="font-size:13px;color:${MUTED};line-height:1.7;margin-top:14px">${t}</p>`;

const infoBox = (label, value) =>
  `<div style="background:${BG};border-radius:10px;padding:14px 18px;margin-top:10px">
    <p style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${MUTED};margin-bottom:4px">${label}</p>
    <p style="font-size:15px;font-weight:600;color:${TEXT}">${value}</p>
  </div>`;

const templates = {

  emailVerification: ({ name, verifyUrl }) => ({
    subject: 'Verify your SmartFood AI account',
    text: `Welcome to SmartFood AI, ${name}!\n\nPlease verify your email by visiting:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: wrap({
      preheader: `Hi ${name}, confirm your email to activate your SmartFood AI account.`,
      body: `
        ${badge('Action Required')}
        ${h1('Verify your email address')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p("Welcome to SmartFood AI! Please confirm your email address to activate your account and start making an impact.")}
        ${btn(verifyUrl, '✅ Verify Email Address')}
        ${fallback(verifyUrl)}
        ${divider()}
        ${muted('This link expires in <strong>24 hours</strong>. If you didn\'t create a SmartFood AI account, you can safely ignore this email.')}
      `,
    }),
  }),

  resendVerification: ({ name, verifyUrl }) => ({
    subject: 'New email verification link — SmartFood AI',
    text: `Hi ${name},\n\nHere's your new verification link:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: wrap({
      preheader: `Hi ${name}, here's your new SmartFood AI verification link.`,
      body: `
        ${badge('Verification Link')}
        ${h1('New verification link')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p("We've generated a fresh verification link for your SmartFood AI account. Click below to verify your email and activate your account.")}
        ${btn(verifyUrl, '✅ Verify Email Address')}
        ${fallback(verifyUrl)}
        ${divider()}
        ${muted('This link expires in <strong>24 hours</strong>. Didn\'t request this? You can safely ignore it.')}
      `,
    }),
  }),

  welcome: ({ name, role }) => {
    const cfg = {
      donor:     { emoji: '🏪', label: 'Food Donor',  desc: 'List your surplus food and our AI will match it with the nearest NGO in real time.',           cta: 'Post Your First Donation',  path: '/donor/dashboard' },
      ngo:       { emoji: '🏢', label: 'NGO Partner', desc: 'Browse available food donations near you and coordinate pickups with our volunteer network.',   cta: 'View Available Donations',  path: '/ngo/dashboard' },
      volunteer: { emoji: '🛵', label: 'Volunteer',   desc: 'Accept delivery assignments and track your routes with live GPS to see your impact grow.',     cta: 'View Your Deliveries',      path: '/volunteer/dashboard' },
    }[role] || { emoji: '🍱', label: 'Member', desc: 'Start making an impact today.', cta: 'Go to Dashboard', path: '/' };

    return {
      subject: `Welcome to SmartFood AI, ${name}! 🎉`,
      text: `Welcome aboard, ${name}!\n\nYour email is verified and your account is active.\n\nGet started: ${BASE_URL}${cfg.path}`,
      html: wrap({
        preheader: `You're all set, ${name}! Your SmartFood AI account is now active.`,
        body: `
          <div style="text-align:center;margin-bottom:24px"><span style="font-size:60px">${cfg.emoji}</span></div>
          ${h1(`Welcome aboard, ${name}!`)}
          ${p('Your email is verified and your SmartFood AI account is active. You\'re now part of a community dedicated to fighting food waste and hunger across India.')}
          <div style="background:linear-gradient(135deg,${BRAND}08,${ORANGE}08);border-radius:14px;padding:20px 22px;margin-top:24px;border:1px solid ${BRAND}15">
            <p style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${BRAND};margin-bottom:10px">YOUR ROLE</p>
            <p style="font-size:17px;font-weight:700;color:${TEXT};margin-bottom:6px">${cfg.emoji} ${cfg.label}</p>
            <p style="font-size:14px;color:${MUTED};line-height:1.65">${cfg.desc}</p>
          </div>
          ${btn(`${BASE_URL}${cfg.path}`, `→ ${cfg.cta}`)}
          ${divider()}
          ${muted('Questions? Reply to this email or contact us at <a href="mailto:support@smartfoodai.com" style="color:' + BRAND + '">support@smartfoodai.com</a>')}
        `,
      }),
    };
  },

  forgotPassword: ({ name, resetUrl }) => ({
    subject: 'Reset your SmartFood AI password',
    text: `Hi ${name},\n\nReset your password:\n${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, ignore this email.`,
    html: wrap({
      preheader: `Hi ${name}, we received a request to reset your SmartFood AI password.`,
      body: `
        ${badge('Password Reset')}
        ${h1('Reset your password')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p("We received a request to reset the password for your SmartFood AI account. Click the button below to choose a new password.")}
        ${btn(resetUrl, '🔑 Reset My Password')}
        ${fallback(resetUrl)}
        ${divider()}
        ${muted('This link expires in <strong>1 hour</strong>. If you didn\'t request this, you can safely ignore this email — your password will not change.')}
      `,
    }),
  }),

  passwordResetConfirm: ({ name }) => ({
    subject: 'Your SmartFood AI password has been changed',
    text: `Hi ${name},\n\nYour password has been successfully changed.\n\nIf you didn't do this, contact us immediately at security@smartfoodai.com.\n\nLog in: ${BASE_URL}/login`,
    html: wrap({
      preheader: 'Your SmartFood AI password was successfully changed.',
      body: `
        <div style="text-align:center;margin-bottom:24px">
          <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;background:${BRAND}12;border-radius:50%">
            <span style="font-size:28px">🔒</span>
          </div>
        </div>
        ${h1('Password changed successfully')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p('Your SmartFood AI password has been successfully updated. You can now log in with your new password.')}
        ${btn(`${BASE_URL}/login`, '→ Log In Now')}
        ${divider()}
        ${muted('Didn\'t make this change? Contact us immediately at <a href="mailto:security@smartfoodai.com" style="color:' + BRAND + '">security@smartfoodai.com</a> — your account may be compromised.')}
      `,
    }),
  }),

  ngoApproved: ({ name, organizationName }) => ({
    subject: `✅ Your NGO account is approved — ${organizationName}`,
    text: `Hi ${name},\n\n${organizationName} has been approved on SmartFood AI!\n\nYou can now log in and start accepting food donations.\n\nLog in: ${BASE_URL}/login`,
    html: wrap({
      preheader: `Great news! ${organizationName} has been approved on SmartFood AI.`,
      body: `
        <div style="text-align:center;margin-bottom:24px"><span style="font-size:60px">🎉</span></div>
        ${badge('Approved', '#06D6A0')}
        ${h1('Your NGO is approved!')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p(`Congratulations! <strong>${organizationName}</strong> has been verified and approved on SmartFood AI.`)}
        ${infoBox('Organization', organizationName)}
        ${p('You can now log in and start receiving food donations from restaurants, hotels, and food businesses near you.', '20px')}
        ${btn(`${BASE_URL}/login`, '→ Log In & Start Receiving Food')}
        ${divider()}
        ${muted('Thank you for joining our mission to fight food waste and hunger. Welcome to the SmartFood AI family!')}
      `,
    }),
  }),

  ngoRejected: ({ name, organizationName, reason }) => ({
    subject: `Application update — ${organizationName}`,
    text: `Hi ${name},\n\nWe were unable to approve ${organizationName} at this time.\n${reason ? `Reason: ${reason}\n` : ''}\nContact us at support@smartfoodai.com for more information.`,
    html: wrap({
      preheader: `An update regarding ${organizationName}'s SmartFood AI application.`,
      body: `
        ${badge('Application Update', MUTED)}
        ${h1('Application update')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p(`Thank you for applying to SmartFood AI with <strong>${organizationName}</strong>. After reviewing your application, we were unable to approve it at this time.`)}
        ${reason ? `<div style="background:#FEF2F2;border-left:4px solid ${BRAND};border-radius:6px;padding:16px 18px;margin-top:20px"><p style="font-size:14px;color:${TEXT}"><strong>Reason:</strong> ${reason}</p></div>` : ''}
        ${p('If you believe this is an error or would like to provide additional information, please contact our support team.', '20px')}
        ${btn('mailto:support@smartfoodai.com', '📧 Contact Support', true)}
        ${divider()}
        ${muted('We apologize for any inconvenience and appreciate your interest in SmartFood AI.')}
      `,
    }),
  }),

  donationReminder: ({ name, foodName, whenText, scheduleUrl }) => ({
    subject: `⏰ Reminder: "${foodName}" donation coming up`,
    text: `Hi ${name},\n\nYour recurring donation "${foodName}" is scheduled for ${whenText}.\n\nManage your schedule: ${scheduleUrl}`,
    html: wrap({
      preheader: `Your recurring donation "${foodName}" is coming up ${whenText}.`,
      body: `
        ${badge('Reminder', '#FF6B35')}
        ${h1('Your donation is coming up')}
        ${p(`Hi <strong>${name}</strong>,`)}
        ${p(`Your recurring donation <strong>${foodName}</strong> is scheduled for <strong>${whenText}</strong>. Please have it ready for pickup.`)}
        ${btn(scheduleUrl, '→ Manage Schedule')}
        ${divider()}
        ${muted("You're receiving this because reminders are enabled for this recurring donation schedule.")}
      `,
    }),
  }),

};

module.exports = templates;
