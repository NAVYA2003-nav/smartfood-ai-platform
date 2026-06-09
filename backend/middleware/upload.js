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

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    cb(new ApiError(400, 'Only JPEG, PNG, or WEBP images are allowed'));
    return;
  }
  cb(null, true);
};

// Cloudinary is active only when all three credentials are present
const useCloudinary = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

let cloudinary = null;
if (useCloudinary) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('✅ Cloudinary configured — donation images will be stored on CDN');
}

// Memory storage when Cloudinary is active (stream buffer to API);
// disk storage otherwise (local dev / CI).
const storage = useCloudinary
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (req, file, cb) => cb(null, DONATION_IMAGES_DIR),
      filename: (req, file, cb) => {
        const ext = ALLOWED_MIME_TYPES[file.mimetype] || path.extname(file.originalname);
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
      },
    });

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

const uploadDonationImages = upload.array('images', 5);

function uploadBufferToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'smartfood-ai/donations',
        resource_type: 'image',
        transformation: [
          { width: 1280, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

// Always returns a Promise — callers must await.
async function filesToImagePayload(files = []) {
  if (!files.length) return [];
  if (!useCloudinary) {
    return files.map((file) => ({
      url: `/uploads/donations/${file.filename}`,
      publicId: file.filename,
    }));
  }
  const results = await Promise.all(
    files.map((f) => uploadBufferToCloudinary(f.buffer))
  );
  return results.map((r) => ({ url: r.secure_url, publicId: r.public_id }));
}

module.exports = { uploadDonationImages, filesToImagePayload, DONATION_IMAGES_DIR };
