const express = require('express');
const { getLogs } = require('../controllers/auditController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.route('/').get(protect, authorize('admin'), getLogs); // Admin only

module.exports = router;