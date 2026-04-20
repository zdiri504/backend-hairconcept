const { Router } = require('express');
const { body } = require('express-validator');

const authRoutes = require('./auth.routes');
const servicesRoutes = require('./services.routes');
const appointmentsRoutes = require('./appointments.routes');
const passwordResetRoutes = require('./passwordReset.routes');
const usersRoutes = require('./users.routes');
const barbersRoutes = require('./barbers.routes');
const productsRoutes = require('./products.routes');
const adminRoutes = require('./admin.routes');
const cartRoutes = require('./cart.routes');
const recommendationsRoutes = require('./recommendations.routes');
const authController = require('../controllers/auth.controller');
const validateRequest = require('../middlewares/validateRequest.middleware');

const router = Router();

const registerValidation = [
	body('fullName').trim().isLength({ min: 2 }).withMessage('Full name is required'),
	body('email').isEmail().withMessage('A valid email is required'),
	body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
	body('confirmPassword')
		.optional()
		.custom((value, { req }) => {
			if (value !== undefined && value !== req.body.password) {
				throw new Error('Passwords do not match');
			}
			return true;
		}),
	validateRequest
];

const loginValidation = [
	body('email').isEmail().withMessage('A valid email is required'),
	body('password').notEmpty().withMessage('Password is required'),
	validateRequest
];

router.use('/auth', authRoutes);
router.post('/client/register', registerValidation, authController.register);
router.post('/client/login', loginValidation, authController.login);
router.post('/admin/login', loginValidation, authController.loginAdmin);
router.use('/services', servicesRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/', passwordResetRoutes);
router.use('/users', usersRoutes);
router.use('/barbers', barbersRoutes);
router.use('/products', productsRoutes);
router.use('/cart', cartRoutes);
router.use('/recommendations', recommendationsRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
