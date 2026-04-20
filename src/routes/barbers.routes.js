const { Router } = require('express');

const barberController = require('../controllers/barber.controller');

const router = Router();

router.get('/', barberController.getAllBarbers);

module.exports = router;
