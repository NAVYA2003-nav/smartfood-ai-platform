const User = require('../models/User');

const DEFAULT_ADMIN_EMAIL = 'admin@smartfoodai.com';
const DEFAULT_ADMIN_PASSWORD = 'Admin@123';

/**
 * Guarantees at least one admin account exists so the platform is always
 * operable after a fresh deploy/seed. Runs once at server startup.
 */
const ensureAdmin = async () => {
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) return;

  await User.create({
    name: 'SmartFood AI Admin',
    email: DEFAULT_ADMIN_EMAIL,
    password: DEFAULT_ADMIN_PASSWORD,
    role: 'admin',
    isEmailVerified: true,
    approvalStatus: 'not_required',
  });

  console.log(`Default admin account created: ${DEFAULT_ADMIN_EMAIL} / ${DEFAULT_ADMIN_PASSWORD}`);
};

module.exports = ensureAdmin;
module.exports.DEFAULT_ADMIN_EMAIL = DEFAULT_ADMIN_EMAIL;
module.exports.DEFAULT_ADMIN_PASSWORD = DEFAULT_ADMIN_PASSWORD;
