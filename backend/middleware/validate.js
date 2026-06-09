const { validationResult } = require('express-validator');
const { ApiError } = require('./errorHandler');

/**
 * Wraps an array of express-validator chains; runs them and forwards a 400
 * ApiError with field-level details if any fail.
 *   router.post('/x', validate([body('email').isEmail()]), handler)
 */
const validate = (chains) => async (req, res, next) => {
  await Promise.all(chains.map((chain) => chain.run(req)));

  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new ApiError(400, 'Validation failed', details));
};

module.exports = validate;
