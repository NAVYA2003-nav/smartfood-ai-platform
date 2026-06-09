const asyncHandler = require('express-async-handler');
const csv = require('csv-parser');
const { Readable } = require('stream');
const User = require('../models/User');
const Donation = require('../models/Donation');
const bcrypt = require('bcryptjs');

// ─── helpers ────────────────────────────────────────────────────────────────

const parseCsvBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const results = [];
    Readable.from(buffer.toString())
      .pipe(csv({ mapHeaders: ({ header }) => header.trim().toLowerCase().replace(/\s+/g, '_') }))
      .on('data', (row) => results.push(row))
      .on('end', () => resolve(results))
      .on('error', reject);
  });

const parseJsonBuffer = (buffer) => {
  try {
    const parsed = JSON.parse(buffer.toString());
    return Array.isArray(parsed) ? parsed : parsed.data || parsed.items || parsed.records || [];
  } catch {
    throw new Error('Invalid JSON format');
  }
};

const parseRows = async (file) => {
  const { buffer, mimetype, originalname } = file;
  if (mimetype === 'application/json' || originalname.endsWith('.json')) {
    return parseJsonBuffer(buffer);
  }
  return parseCsvBuffer(buffer);
};

// ─── controllers ─────────────────────────────────────────────────────────────

// @desc   Preview import data (no DB writes) — returns first 10 rows + schema detection
// @route  POST /api/admin/import/preview
// @access Admin
exports.previewImport = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  const rows = await parseRows(req.file);
  if (!rows.length) return res.status(400).json({ success: false, message: 'File is empty or unparseable' });

  const columns = Object.keys(rows[0]);
  const sampleRows = rows.slice(0, 10);

  res.json({
    success: true,
    data: {
      totalRows: rows.length,
      columns,
      sample: sampleRows,
      detectedType: detectImportType(columns),
    },
  });
});

const detectImportType = (columns) => {
  const lc = columns.map((c) => c.toLowerCase());
  if (lc.includes('registration_number') || lc.includes('registrationnumber') || lc.includes('ngo_name')) return 'ngo';
  if (lc.includes('food_name') || lc.includes('foodname') || lc.includes('donor_name')) return 'donation';
  if (lc.includes('email') && lc.includes('role')) return 'user';
  return 'unknown';
};

// @desc   Import NGOs from CSV/JSON
// @route  POST /api/admin/import/ngos
// @access Admin
exports.importNGOs = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  const rows = await parseRows(req.file);
  const results = { created: 0, skipped: 0, errors: [] };

  for (const row of rows) {
    const email = (row.email || row.contact_email || '').trim().toLowerCase();
    const name = (row.ngo_name || row.name || row.organisation_name || '').trim();
    const regNum = (row.registration_number || row.reg_no || row.registrationnumber || '').trim();
    const orgName = name;

    if (!email || !name || !regNum) {
      results.errors.push({ row: name || email || '?', reason: 'Missing required fields (name, email, registration_number)' });
      continue;
    }

    const exists = await User.findOne({ email });
    if (exists) { results.skipped++; continue; }

    try {
      const tempPassword = `SmartFood@${Math.random().toString(36).slice(-6)}`;
      await User.create({
        name,
        email,
        password: await bcrypt.hash(tempPassword, 12),
        role: 'ngo',
        isEmailVerified: true,
        approvalStatus: 'approved',
        ngoProfile: {
          organizationName: orgName,
          registrationNumber: regNum,
          capacity: parseInt(row.capacity || row.daily_capacity || '0', 10) || 0,
        },
        location: {
          type: 'Point',
          coordinates: [
            parseFloat(row.longitude || row.lng || '0') || 0,
            parseFloat(row.latitude || row.lat || '0') || 0,
          ],
          address: row.address || row.city || '',
        },
      });
      results.created++;
    } catch (err) {
      results.errors.push({ row: email, reason: err.message });
    }
  }

  res.json({
    success: true,
    message: `Import complete: ${results.created} NGOs created, ${results.skipped} skipped (duplicate email), ${results.errors.length} errors`,
    data: results,
  });
});

// @desc   Import Donors from CSV/JSON
// @route  POST /api/admin/import/donors
// @access Admin
exports.importDonors = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  const rows = await parseRows(req.file);
  const results = { created: 0, skipped: 0, errors: [] };

  for (const row of rows) {
    const email = (row.email || row.contact_email || '').trim().toLowerCase();
    const name = (row.donor_name || row.restaurant_name || row.name || '').trim();
    const donorType = (row.donor_type || row.type || 'restaurant').trim().toLowerCase();

    if (!email || !name) {
      results.errors.push({ row: name || email || '?', reason: 'Missing name or email' });
      continue;
    }

    const exists = await User.findOne({ email });
    if (exists) { results.skipped++; continue; }

    try {
      const tempPassword = `SmartFood@${Math.random().toString(36).slice(-6)}`;
      await User.create({
        name,
        email,
        password: await bcrypt.hash(tempPassword, 12),
        role: 'donor',
        isEmailVerified: true,
        approvalStatus: 'not_required',
        donorProfile: {
          organizationName: name,
          donorType: ['restaurant', 'hotel', 'catering', 'individual', 'other'].includes(donorType) ? donorType : 'other',
        },
        location: {
          type: 'Point',
          coordinates: [
            parseFloat(row.longitude || row.lng || '0') || 0,
            parseFloat(row.latitude || row.lat || '0') || 0,
          ],
          address: row.address || row.city || '',
        },
      });
      results.created++;
    } catch (err) {
      results.errors.push({ row: email, reason: err.message });
    }
  }

  res.json({
    success: true,
    message: `Import complete: ${results.created} donors created, ${results.skipped} skipped, ${results.errors.length} errors`,
    data: results,
  });
});

// @desc   Get import history / summary from DB
// @route  GET /api/admin/import/summary
// @access Admin
exports.getImportSummary = asyncHandler(async (req, res) => {
  const [totalNGOs, totalDonors, totalVolunteers, totalDonations] = await Promise.all([
    User.countDocuments({ role: 'ngo' }),
    User.countDocuments({ role: 'donor' }),
    User.countDocuments({ role: 'volunteer' }),
    Donation.countDocuments(),
  ]);

  res.json({
    success: true,
    data: { totalNGOs, totalDonors, totalVolunteers, totalDonations },
  });
});
