const { Router } = require('express');
const { body, param } = require('express-validator');

const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const validateRequest = require('../middlewares/validateRequest.middleware');
const adminController = require('../controllers/admin.controller');

const router = Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest
  ],
  authController.loginAdmin
);

router.get('/dashboard/stats', authMiddleware, requireRole('admin'), adminController.getDashboardStats);
router.get('/dashboard/revenue', authMiddleware, requireRole('admin'), adminController.getRevenueSeries);

router.get('/appointments', authMiddleware, requireRole('admin'), adminController.getAppointments);
router.patch(
  '/appointments/:id',
  authMiddleware,
  requireRole('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('id must be a positive integer'),
    body('status')
      .isIn(['pending', 'confirmed', 'refused', 'completed', 'cancelled'])
      .withMessage('Invalid status'),
    validateRequest
  ],
  adminController.updateAppointmentStatus
);

router.get('/planning/blocked', authMiddleware, requireRole('admin'), adminController.getBlockedSlots);
router.post(
  '/planning/blocked',
  authMiddleware,
  requireRole('admin'),
  [
    body('date').isISO8601().withMessage('date is required'),
    body('slot').trim().notEmpty().withMessage('slot is required'),
    body('reason').trim().notEmpty().withMessage('reason is required'),
    validateRequest
  ],
  adminController.createBlockedSlot
);

router.get('/services', authMiddleware, requireRole('admin'), adminController.getServices);
router.post(
  '/services',
  authMiddleware,
  requireRole('admin'),
  [
    body('name').trim().notEmpty().withMessage('name is required'),
    body('duration').isInt({ min: 5 }).withMessage('duration is invalid'),
    body('price').isFloat({ min: 0 }).withMessage('price is invalid'),
    body('active').isBoolean().withMessage('active is required'),
    validateRequest
  ],
  adminController.createService
);
router.put(
  '/services',
  authMiddleware,
  requireRole('admin'),
  [
    body('id').isInt({ min: 1 }).withMessage('id is required'),
    body('name').trim().notEmpty().withMessage('name is required'),
    body('duration').isInt({ min: 5 }).withMessage('duration is invalid'),
    body('price').isFloat({ min: 0 }).withMessage('price is invalid'),
    body('active').isBoolean().withMessage('active is required'),
    validateRequest
  ],
  adminController.updateService
);
router.delete(
  '/services/:id',
  authMiddleware,
  requireRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('id is required'), validateRequest],
  adminController.deleteService
);

router.get('/products', authMiddleware, requireRole('admin'), adminController.getProducts);
router.post(
  '/products',
  authMiddleware,
  requireRole('admin'),
  [
    body('name').trim().notEmpty().withMessage('name is required'),
    body('price').isFloat({ min: 0 }).withMessage('price is invalid'),
    body('stock').isInt({ min: 0 }).withMessage('stock is invalid'),
    body('category').trim().notEmpty().withMessage('category is required'),
    validateRequest
  ],
  adminController.createProduct
);
router.put(
  '/products',
  authMiddleware,
  requireRole('admin'),
  [
    body('id').isInt({ min: 1 }).withMessage('id is required'),
    body('name').trim().notEmpty().withMessage('name is required'),
    body('price').isFloat({ min: 0 }).withMessage('price is invalid'),
    body('stock').isInt({ min: 0 }).withMessage('stock is invalid'),
    body('category').trim().notEmpty().withMessage('category is required'),
    validateRequest
  ],
  adminController.updateProduct
);
router.delete(
  '/products/:id',
  authMiddleware,
  requireRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('id is required'), validateRequest],
  adminController.deleteProduct
);

router.get('/promotions', authMiddleware, requireRole('admin'), adminController.getPromotions);
router.post(
  '/promotions',
  authMiddleware,
  requireRole('admin'),
  [
    body('code').trim().notEmpty().withMessage('code is required'),
    body('label').trim().notEmpty().withMessage('label is required'),
    body('discountPercent').isInt({ min: 1, max: 90 }).withMessage('discountPercent is invalid'),
    body('startsAt').isISO8601().withMessage('startsAt is required'),
    body('endsAt').isISO8601().withMessage('endsAt is required'),
    body('active').isBoolean().withMessage('active is required'),
    validateRequest
  ],
  adminController.createPromotion
);
router.put(
  '/promotions',
  authMiddleware,
  requireRole('admin'),
  [
    body('id').isInt({ min: 1 }).withMessage('id is required'),
    body('code').trim().notEmpty().withMessage('code is required'),
    body('label').trim().notEmpty().withMessage('label is required'),
    body('discountPercent').isInt({ min: 1, max: 90 }).withMessage('discountPercent is invalid'),
    body('startsAt').isISO8601().withMessage('startsAt is required'),
    body('endsAt').isISO8601().withMessage('endsAt is required'),
    body('active').isBoolean().withMessage('active is required'),
    validateRequest
  ],
  adminController.updatePromotion
);
router.delete(
  '/promotions/:id',
  authMiddleware,
  requireRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('id is required'), validateRequest],
  adminController.deletePromotion
);

router.get('/clients', authMiddleware, requireRole('admin'), adminController.getClients);
router.get(
  '/clients/:id/appointments',
  authMiddleware,
  requireRole('admin'),
  [param('id').isInt({ min: 1 }).withMessage('id is required'), validateRequest],
  adminController.getClientAppointments
);

module.exports = router;
