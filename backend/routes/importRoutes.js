const express = require('express');
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { previewImport, importNGOs, importDonors, getImportSummary } = require('../controllers/importController');

const router = express.Router();

// Memory storage — file processed as Buffer, not persisted to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = ['text/csv', 'application/json', 'application/vnd.ms-excel'];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(csv|json)$/i)) {
      return cb(null, true);
    }
    cb(new Error('Only CSV and JSON files are allowed'));
  },
});

router.use(protect, authorize('admin'));

router.get('/summary', getImportSummary);
router.post('/preview', upload.single('file'), previewImport);
router.post('/ngos', upload.single('file'), importNGOs);
router.post('/donors', upload.single('file'), importDonors);

module.exports = router;
