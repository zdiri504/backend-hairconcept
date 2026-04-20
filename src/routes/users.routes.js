const { Router } = require('express');
const { body } = require('express-validator');

const authMiddleware = require('../middlewares/auth.middleware');
const validateRequest = require('../middlewares/validateRequest.middleware');
const userController = require('../controllers/user.controller');

const router = Router();

router.get('/me', authMiddleware, userController.getMyProfile);
router.put(
  '/me',
  authMiddleware,
  [
    body('fullName').optional().trim().notEmpty().withMessage('fullName cannot be empty'),
    body('email').optional().isEmail().withMessage('A valid email is required'),
    body('phone').optional().trim().isLength({ min: 6 }).withMessage('Phone is invalid'),
    validateRequest
  ],
  userController.updateMyProfile
);

module.exports = router;
