const { Router } = require('express');

const recommendationController = require('../controllers/recommendation.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = Router();

router.get('/me', authMiddleware, requireRole('client'), recommendationController.getMyRecommendations);

module.exports = router;
