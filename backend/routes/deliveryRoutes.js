const express = require('express');
const { body, param } = require('express-validator');

const { rateVolunteer } = require('../controllers/deliveryController');
const { protect, authorize, requireApproved } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Rating a volunteer is an NGO action on a shared Delivery resource — kept in
// its own small router (rather than added to ngoRoutes/ngoController) so
// Module 4 stays untouched.
router.post(
  '/:id/rate-volunteer',
  protect,
  authorize('ngo'),
  requireApproved,
  validate([
    param('id').isMongoId(),
    body('score').isInt({ min: 1, max: 5 }),
    body('feedback').optional().isString().isLength({ max: 500 }),
  ]),
  rateVolunteer
);

module.exports = router;
