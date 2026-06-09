const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { chat } = require('../controllers/chatController');

const router = express.Router();

// Allow both authenticated and guest users to chat
router.post(
  '/',
  (req, res, next) => {
    // Optional auth — don't reject unauthenticated requests
    protect(req, res, () => next());
  },
  validate([body('message').trim().notEmpty().withMessage('Message cannot be empty').isLength({ max: 500 })]),
  chat
);

module.exports = router;
