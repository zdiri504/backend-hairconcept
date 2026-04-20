const { Router } = require('express');
const { body, param } = require('express-validator');

const appointmentController = require('../controllers/appointment.controller');
const validateRequest = require('../middlewares/validateRequest.middleware');
const authMiddleware = require('../middlewares/auth.middleware');
const optionalAuthMiddleware = require('../middlewares/optionalAuth.middleware');

const router = Router();

router.get('/slots', appointmentController.getAvailableSlots);
router.get('/history', authMiddleware, appointmentController.getAppointmentHistory);

router.get('/', appointmentController.getAllAppointments);
router.get(
  '/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Appointment id must be a positive integer'),
    validateRequest
  ],
  appointmentController.getAppointmentById
);

router.post(
  '/',
  optionalAuthMiddleware,
  [
    body('serviceId').optional().isInt({ min: 1 }).withMessage('serviceId must be a positive integer'),
    body('service_id').optional().isInt({ min: 1 }).withMessage('service_id must be a positive integer'),
    body('date').optional().isISO8601().withMessage('date must be valid YYYY-MM-DD'),
    body('slot').trim().notEmpty().withMessage('slot is required'),
    validateRequest
  ],
  appointmentController.createAppointment
);

router.patch(
  '/:id/cancel',
  authMiddleware,
  [
    param('id').isInt({ min: 1 }).withMessage('Appointment id must be a positive integer'),
    validateRequest
  ],
  appointmentController.cancelAppointment
);

router.patch(
  '/:id/status',
  authMiddleware,
  [
    param('id').isInt({ min: 1 }).withMessage('Appointment id must be a positive integer'),
    body('status')
      .isIn(['pending', 'confirmed', 'completed', 'cancelled'])
      .withMessage('Invalid status value'),
    validateRequest
  ],
  appointmentController.updateAppointmentStatus
);

router.delete(
  '/:id',
  authMiddleware,
  [
    param('id').isInt({ min: 1 }).withMessage('Appointment id must be a positive integer'),
    validateRequest
  ],
  appointmentController.deleteAppointment
);

module.exports = router;
