const { Router } = require('express');
const { body, param } = require('express-validator');

const passwordResetController = require('../controllers/passwordReset.controller');
const validateRequest = require('../middlewares/validateRequest.middleware');

const router = Router();

const emailValidation = body('email').isEmail().withMessage('A valid email is required');
const passwordValidation = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters long');
const tokenValidation = param('token')
  .isString()
  .isLength({ min: 20 })
  .withMessage('A valid reset token is required');

const accountTypeValidation = body('accountType')
  .optional()
  .isIn(['client', 'admin'])
  .withMessage('accountType must be client or admin');

router.post(
  '/auth/forgot-password',
  [emailValidation, accountTypeValidation, validateRequest],
  passwordResetController.forgotPassword
);

router.post(
  '/auth/reset-password',
  [
    body('token').isString().isLength({ min: 20 }).withMessage('A valid reset token is required'),
    passwordValidation,
    accountTypeValidation,
    validateRequest
  ],
  passwordResetController.resetPassword
);

router.post(
  '/client/forgot-password',
  [emailValidation, validateRequest],
  passwordResetController.forgotPasswordClient
);

router.post(
  '/client/reset-password/:token',
  [tokenValidation, passwordValidation, validateRequest],
  passwordResetController.resetPasswordClient
);

router.post(
  '/admin/forgot-password',
  [emailValidation, validateRequest],
  passwordResetController.forgotPasswordAdmin
);

router.post(
  '/admin/reset-password/:token',
  [tokenValidation, passwordValidation, validateRequest],
  passwordResetController.resetPasswordAdmin
);

module.exports = router;
