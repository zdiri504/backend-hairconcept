const { Router } = require('express');
const { body, param } = require('express-validator');

const cartController = require('../controllers/cart.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const validateRequest = require('../middlewares/validateRequest.middleware');

const router = Router();

router.use(authMiddleware, requireRole('client'));

router.get('/', cartController.getCart);

router.post(
  '/items',
  [
    body('productId').isInt({ min: 1 }).withMessage('productId is required'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('quantity is invalid'),
    validateRequest
  ],
  cartController.addItem
);

router.patch(
  '/items/:productId',
  [
    param('productId').isInt({ min: 1 }).withMessage('productId is invalid'),
    body('quantity').isInt({ min: 0 }).withMessage('quantity must be >= 0'),
    validateRequest
  ],
  cartController.updateItemQuantity
);

router.delete(
  '/items/:productId',
  [param('productId').isInt({ min: 1 }).withMessage('productId is invalid'), validateRequest],
  cartController.removeItem
);

router.delete('/clear', cartController.clearCart);

module.exports = router;
