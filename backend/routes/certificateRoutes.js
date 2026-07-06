const express = require('express');
const { param } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  donationCertificate,
  volunteerCertificate,
  ngoCertificate,
  impactReport,
} = require('../controllers/certificateController');

const router = express.Router();
router.use(protect);

router.get('/donation/:id', validate([param('id').custom((v) => v === 'latest' || /^[a-f\d]{24}$/i.test(v)).withMessage('Invalid donation id')]), donationCertificate);
router.get('/volunteer/:userId', validate([param('userId').custom((v) => v === 'me' || /^[a-f\d]{24}$/i.test(v)).withMessage('Invalid user id')]), volunteerCertificate);
router.get('/ngo/:ngoId', validate([param('ngoId').custom((v) => v === 'me' || /^[a-f\d]{24}$/i.test(v)).withMessage('Invalid NGO id')]), ngoCertificate);
router.get('/impact-report', impactReport);

module.exports = router;
