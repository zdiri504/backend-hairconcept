const { Router } = require('express');
const { body } = require('express-validator');

const authController = require('../controllers/auth.controller');
const validateRequest = require('../middlewares/validateRequest.middleware');
const authMiddleware = require('../middlewares/auth.middleware');

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('A valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    validateRequest
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest
  ],
  authController.login
);

router.post(
  '/admin/login',
  [
    body('email').isEmail().withMessage('A valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest
  ],
  authController.loginAdmin
);

router.get('/me', authMiddleware, authController.getCurrentUser);

module.exports = router;
