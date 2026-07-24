const express = require('express');
const { getPlans } = require('../controllers/installmentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getPlans);

module.exports = router;