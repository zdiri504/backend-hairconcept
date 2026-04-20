const { Router } = require('express');
const { body, param } = require('express-validator');

const serviceController = require('../controllers/service.controller');
const validateRequest = require('../middlewares/validateRequest.middleware');
const authMiddleware = require('../middlewares/auth.middleware');

const router = Router();

router.get('/', serviceController.getAllServices);
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Service id must be a positive integer'), validateRequest],
  serviceController.getServiceById
);

router.post(
  '/',
  authMiddleware,
  [
    body('name').trim().notEmpty().withMessage('Service name is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('duration_minutes')
      .isInt({ min: 5 })
      .withMessage('Duration must be at least 5 minutes'),
    validateRequest
  ],
  serviceController.createService
);

router.put(
  '/:id',
  authMiddleware,
  [
    param('id').isInt({ min: 1 }).withMessage('Service id must be a positive integer'),
    body('name').optional().trim().notEmpty().withMessage('Service name cannot be empty'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('duration_minutes')
      .optional()
      .isInt({ min: 5 })
      .withMessage('Duration must be at least 5 minutes'),
    validateRequest
  ],
  serviceController.updateService
);

router.delete(
  '/:id',
  authMiddleware,
  [param('id').isInt({ min: 1 }).withMessage('Service id must be a positive integer'), validateRequest],
  serviceController.deleteService
);

module.exports = router;
