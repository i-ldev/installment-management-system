const express = require('express');
const {
  recordPayment,
  getPaymentsByPlan,
  getAllPayments, // NEW

} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getAllPayments).post(recordPayment); // Updated
router.route('/:planId').get(getPaymentsByPlan);

module.exports = router;