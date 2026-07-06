const path = require('path');
const fs = require('fs');
const asyncHandler = require('express-async-handler');

const APP_DIR = path.join(__dirname, '..', 'uploads', 'app');

const ANDROID = {
  filename: 'SmartFoodAI.apk',
  contentType: 'application/vnd.android.package-archive',
};
const WINDOWS = {
  filename: 'SmartFoodAI-Setup.exe',
  contentType: 'application/octet-stream',
};

function fileMeta(filename) {
  const filePath = path.join(APP_DIR, filename);
  const available = fs.existsSync(filePath);
  let sizeMB = null;
  if (available) {
    const { size } = fs.statSync(filePath);
    sizeMB = (size / (1024 * 1024)).toFixed(1);
  }
  return { available, sizeMB, filePath };
}

// GET /api/download/info  — public, no auth required
exports.getDownloadInfo = asyncHandler(async (_req, res) => {
  const android = fileMeta(ANDROID.filename);
  const windows = fileMeta(WINDOWS.filename);
  const version = process.env.APP_VERSION || '1.0.0';

  res.json({
    success: true,
    data: {
      version,
      pwaAvailable: true,
      android: {
        available: android.available,
        filename: ANDROID.filename,
        sizeMB: android.sizeMB,
        minSdk: 21,
        minAndroidVersion: '5.0 (Lollipop)',
        requirements: ['Android 5.0+', '~45 MB storage', 'Internet access'],
      },
      windows: {
        available: windows.available,
        filename: WINDOWS.filename,
        sizeMB: windows.sizeMB,
        minWindowsVersion: 'Windows 10 (1903+)',
        requirements: ['Windows 10 1903+', '~120 MB storage', 'Internet access'],
      },
      // Kept for backward-compatibility with older frontend code
      apkAvailable: android.available,
      apkSizeMB: android.sizeMB,
      apkFilename: ANDROID.filename,
    },
  });
});

// GET /api/download/apk  (legacy alias) + GET /api/download/android
function streamFile({ filePath, filename, contentType, notFoundMsg }, res) {
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: notFoundMsg });
  }
  const { size } = fs.statSync(filePath);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', size);
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  fs.createReadStream(filePath).pipe(res);
}

exports.downloadApk = asyncHandler(async (_req, res) => {
  streamFile({
    filePath: path.join(APP_DIR, ANDROID.filename),
    filename: ANDROID.filename,
    contentType: ANDROID.contentType,
    notFoundMsg: 'Android APK is not yet available. Please check back soon.',
  }, res);
});

exports.downloadAndroid = exports.downloadApk;

exports.downloadWindows = asyncHandler(async (_req, res) => {
  streamFile({
    filePath: path.join(APP_DIR, WINDOWS.filename),
    filename: WINDOWS.filename,
    contentType: WINDOWS.contentType,
    notFoundMsg: 'Windows installer is not yet available. Please check back soon.',
  }, res);
});
