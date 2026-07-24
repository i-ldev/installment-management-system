const express = require('express');
const { getDashboardSummary, getRecentActivity, getMonthlySales, getOverdueList, getDashboardFocus, getCustomerFocus, getSalesSummary } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.route('/summary').get(getDashboardSummary);
router.route('/recent-activity').get(getRecentActivity);
router.route('/monthly-sales').get(authorize('admin'), getMonthlySales);
router.route('/overdue-list').get(authorize('admin'), getOverdueList);
router.route('/dashboard-focus').get(getDashboardFocus);
router.route('/customer-focus/:customerId').get(getCustomerFocus);
router.route('/sales-summary').get(getSalesSummary); // NEW

module.exports = router;