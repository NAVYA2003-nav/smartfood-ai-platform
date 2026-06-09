const express = require('express');
const { protect } = require('../middleware/auth');
const {
  donationCertificate,
  volunteerCertificate,
  ngoCertificate,
  impactReport,
} = require('../controllers/certificateController');

const router = express.Router();
router.use(protect);

router.get('/donation/:id', donationCertificate);
router.get('/volunteer/:userId', volunteerCertificate);
router.get('/ngo/:ngoId', ngoCertificate);
router.get('/impact-report', impactReport);

module.exports = router;
