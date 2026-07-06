const express = require('express');
const {
  getDownloadInfo,
  downloadApk,
  downloadAndroid,
  downloadWindows,
} = require('../controllers/downloadController');

const router = express.Router();

// All public — no authentication required
router.get('/info',    getDownloadInfo);
router.get('/apk',     downloadApk);      // legacy alias kept for backwards compat
router.get('/android', downloadAndroid);
router.get('/windows', downloadWindows);

module.exports = router;
