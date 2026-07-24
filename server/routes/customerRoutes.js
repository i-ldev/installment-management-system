const express = require('express');
const {
  getCustomers,
  getCustomerSummary, // NEW
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// NEW: Must be before /:id so Express doesn't treat 'summary' as an ID
router.route('/summary').get(getCustomerSummary);

router.route('/')
  .get(getCustomers)
  .post(createCustomer);

router.route('/:id')
  .get(getCustomerById)
  .put(updateCustomer)
  .delete(authorize('admin'), deleteCustomer);

module.exports = router;