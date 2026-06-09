const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { ApiError } = require('./errorHandler');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const DONATION_IMAGES_DIR = path.join(UPLOAD_ROOT, 'donations');

// Ensure the upload directory tree exists before multer ever needs it
fs.mkdirSync(DONATION_IMAGES_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DONATION_IMAGES_DIR),
  filename: (req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || path.extname(file.originalname);
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    cb(new ApiError(400, 'Only JPEG, PNG, or WEBP images are allowed'));
    return;
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

const uploadDonationImages = upload.array('images', 5);

// Maps multer's saved files to the Donation model's `images: [{ url, publicId }]` shape
const filesToImagePayload = (files = []) =>
  files.map((file) => ({
    url: `/uploads/donations/${file.filename}`,
    publicId: file.filename,
  }));

module.exports = { uploadDonationImages, filesToImagePayload, DONATION_IMAGES_DIR };
