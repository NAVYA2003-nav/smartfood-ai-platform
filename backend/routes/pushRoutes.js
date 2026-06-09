const express = require('express');
const { protect } = require('../middleware/auth');
const { registerToken, unregisterToken } = require('../controllers/pushController');

const router = express.Router();

router.use(protect);
router.post('/register', registerToken);
router.delete('/unregister', unregisterToken);

module.exports = router;
