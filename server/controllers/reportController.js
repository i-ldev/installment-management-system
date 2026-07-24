const Sale = require('../models/Sale');
const InstallmentPlan = require('../models/InstallmentPlan');
const StockUnit = require('../models/StockUnit');
const Customer = require('../models/Customer');
const Payment = require('../models/Payment');

// @desc    Get dashboard summary stats
// @route   GET /api/reports/summary
// @access  Private
exports.getDashboardSummary = async (req, res, next) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const today = new Date(); // Get current timestamp for overdue check
    
    const todaySales = await Sale.aggregate([
      { $match: { saleDate: { $gte: startOfDay } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);
    const todaySalesTotal = todaySales.length > 0 ? todaySales[0].total : 0;

    const activePlans = await InstallmentPlan.find({ status: 'active' });
    const activeInstallmentsCount = activePlans.length;
    const closedInstallmentsCount = await InstallmentPlan.countDocuments({ status: 'completed' });
    const expectedCollection = activePlans.reduce((sum, plan) => sum + (plan.monthlyAmount || 0), 0);

        // FIX: Count unique CLIENTS (Plans) with overdue payments, not individual months
    const overdueStats = await InstallmentPlan.aggregate([
      { $unwind: "$schedule" },
      { $match: { 
          "schedule.status": { $ne: "paid" }, 
          "schedule.dueDate": { $lt: today } 
      } },
      { $group: { _id: "$_id" } }, // Group by Plan ID so each client only counts as 1
      { $count: "overdueCount" }
    ]);
    const overdueCount = overdueStats.length > 0 ? overdueStats[0].overdueCount : 0;

    const lowStockCount = await StockUnit.countDocuments({ status: 'in-stock' });
    const totalCustomers = await Customer.countDocuments();

    res.status(200).json({
      todaySalesTotal,
      activeInstallmentsCount,
      closedInstallmentsCount,
      expectedCollection,
      overdueCount,
      lowStockCount,
      totalCustomers
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get recent activity (Sales & Payments)
// @route   GET /api/reports/recent-activity
// @access  Private
exports.getRecentActivity = async (req, res, next) => {
  try {
    const recentSales = await Sale.find()
      .populate('customerId', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const recentPayments = await Payment.find()
      .populate('receivedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const salesActivity = recentSales.map(sale => ({
      type: 'Sale',
      description: `New sale to ${sale.customerId?.name || 'Deleted Customer'}`,
      amount: sale.totalAmount,
      date: sale.createdAt,
    }));

    const paymentsActivity = recentPayments.map(payment => ({
      type: 'Payment',
      description: `Payment received by ${payment.receivedBy?.name || 'Staff'}`,
      amount: payment.amountPaid,
      date: payment.createdAt,
    }));

    const combinedActivity = [...salesActivity, ...paymentsActivity]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    res.status(200).json(combinedActivity);
  } catch (error) {
    next(error);
  }
};

// @desc    Get monthly sales data for charts
// @route   GET /api/reports/monthly-sales
// @access  Private
exports.getMonthlySales = async (req, res, next) => {
  try {
    const monthlySales = await Sale.aggregate([
      {
        $group: {
          _id: { year: { $year: "$saleDate" }, month: { $month: "$saleDate" } },
          totalRevenue: { $sum: "$totalAmount" },
          salesCount: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      { $limit: 6 }
    ]);

    const formattedData = monthlySales.map(item => ({
      month: new Date(item._id.year, item._id.month - 1).toLocaleString('default', { month: 'short' }),
      revenue: item.totalRevenue || 0,
      sales: item.salesCount || 0
    }));

    res.status(200).json(formattedData);
  } catch (error) {
    next(error);
  }
};

// @desc    Get list of customers with overdue payments
// @route   GET /api/reports/overdue-list
// @access  Private
exports.getOverdueList = async (req, res, next) => {
  try {
    const today = new Date();

    const overdueList = await InstallmentPlan.aggregate([
      { $unwind: "$schedule" },
      { $match: { 
          "schedule.status": { $ne: "paid" }, 
          "schedule.dueDate": { $lt: today } 
      } },
      {
        $lookup: {
          from: 'sales',
          localField: 'saleId',
          foreignField: '_id',
          as: 'saleInfo'
        }
      },
      { $unwind: { path: "$saleInfo", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'customers',
          localField: 'saleInfo.customerId',
          foreignField: '_id',
          as: 'customerInfo'
        }
      },
      { $unwind: { path: "$customerInfo", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$_id",
          customerName: { $first: { $ifNull: ["$customerInfo.name", "Deleted Customer"] } },
          phone: { $first: { $ifNull: ["$customerInfo.phone", "N/A"] } },
          overdueAmount: { $sum: "$schedule.amountDue" },
          overdueMonths: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json(overdueList);
  } catch (error) {
    next(error);
  }
};

// @desc    Get latest active installment for dashboard focus panel
// @route   GET /api/reports/dashboard-focus
// @access  Private
exports.getDashboardFocus = async (req, res, next) => {
  try {
    const plan = await InstallmentPlan.findOne({ status: 'active' })
      .populate({ path: 'saleId', populate: { path: 'customerId', select: 'name phone' } })
      .sort({ createdAt: -1 });

    if (!plan) {
      return res.status(200).json({ plan: null, payments: [], chartData: [] });
    }

    const payments = await Payment.find({ planId: plan._id })
      .populate('receivedBy', 'name')
      .sort({ paymentDate: -1 })
      .limit(5);

    let paidAmount = plan.downPayment || 0;
    let pendingAmount = 0;

    if (plan.schedule && plan.schedule.length > 0) {
      plan.schedule.forEach(entry => {
        if (entry.status === 'paid') {
          paidAmount += entry.amountDue;
        } else {
          pendingAmount += entry.amountDue;
        }
      });
    } else {
      pendingAmount = plan.remainingBalance || plan.totalAmount || 0;
    }

    const chartData = [
      { name: 'Paid', value: paidAmount, color: '#10b981' },
      { name: 'Pending', value: pendingAmount, color: '#f59e0b' }
    ];

    res.status(200).json({ plan, payments, chartData });
  } catch (error) {
    next(error);
  }
};

// @desc    Get specific customer installment details for dashboard
// @route   GET /api/reports/customer-focus/:customerId
// @access  Private
exports.getCustomerFocus = async (req, res, next) => {
  try {
    const customerId = req.params.customerId;
    const customer = await Customer.findById(customerId);
    
    const sale = await Sale.findOne({ customerId }).sort({ createdAt: -1 });
    if (!sale) {
      return res.status(200).json({ customer, sale: null, plan: null, payments: [], chartData: [] });
    }

    const plan = await InstallmentPlan.findOne({ saleId: sale._id });
    const payments = plan ? await Payment.find({ planId: plan._id }).populate('receivedBy', 'name').sort({ paymentDate: -1 }) : [];

    let paidAmount = plan ? (plan.downPayment || 0) : 0;
    let pendingAmount = 0;
    let overdueAmount = 0;
    const today = new Date();

    if (plan && plan.schedule && plan.schedule.length > 0) {
      plan.schedule.forEach(entry => {
        if (entry.status === 'paid') {
          paidAmount += entry.amountDue;
        } else {
          pendingAmount += entry.amountDue;
          if (new Date(entry.dueDate) < today) {
            overdueAmount += entry.amountDue;
          }
        }
      });
    } else if (plan) {
      pendingAmount = plan.remainingBalance || plan.totalAmount || 0;
    }

    const chartData = [
      { name: 'Paid', value: paidAmount, color: '#10b981' },
      { name: 'Pending', value: pendingAmount, color: '#f59e0b' }
    ];

    res.status(200).json({ customer, sale, plan, payments, chartData, paidAmount, pendingAmount, overdueAmount });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sales summary for Sales Center KPIs (Dynamic Month)
// @route   GET /api/reports/sales-summary
// @access  Private
exports.getSalesSummary = async (req, res, next) => {
  try {
    const now = new Date();
    let startOfMonth, endOfMonth, startOfLastMonth, endOfLastMonth;

    // NEW: If a month filter is provided (e.g. "2026-06"), calculate for that month
    if (req.query.month) {
      const [year, month] = req.query.month.split('-').map(Number);
      startOfMonth = new Date(year, month - 1, 1);
      endOfMonth = new Date(year, month, 0, 23, 59, 59);
      
      startOfLastMonth = new Date(year, month - 2, 1);
      endOfLastMonth = new Date(year, month - 1, 0, 23, 59, 59);
    } else {
      // Default to current month
      startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      
      startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    }

    const calcGrowth = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    // Current Period Data
    const currentAgg = await Sale.aggregate([
      { $match: { saleDate: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: "$saleType", total: { $sum: "$totalAmount" } } }
    ]);
    
    let currentTotal = 0, currentCash = 0, currentInst = 0;
    currentAgg.forEach(item => {
      currentTotal += item.total;
      if (item._id === 'cash') currentCash = item.total;
      if (item._id === 'installment') currentInst = item.total;
    });

    // Last Period Data
    const lastAgg = await Sale.aggregate([
      { $match: { saleDate: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
      { $group: { _id: "$saleType", total: { $sum: "$totalAmount" } } }
    ]);
    
    let lastTotal = 0, lastCash = 0, lastInst = 0;
    lastAgg.forEach(item => {
      lastTotal += item.total;
      if (item._id === 'cash') lastCash = item.total;
      if (item._id === 'installment') lastInst = item.total;
    });

    // Customer Growth for the period
    const currentMonthCustomers = await Sale.distinct('customerId', { saleDate: { $gte: startOfMonth, $lte: endOfMonth } });
    const lastMonthCustomers = await Sale.distinct('customerId', { saleDate: { $gte: startOfLastMonth, $lte: endOfLastMonth } });
    
    res.status(200).json({
      totalSales: currentTotal,
      totalSalesGrowth: calcGrowth(currentTotal, lastTotal),
      cashSales: currentCash,
      cashSalesGrowth: calcGrowth(currentCash, lastCash),
      installmentSales: currentInst,
      installmentSalesGrowth: calcGrowth(currentInst, lastInst),
      totalCustomers: currentMonthCustomers.length, // Changed to "Customers this period"
      totalCustomersGrowth: calcGrowth(currentMonthCustomers.length, lastMonthCustomers.length)
    });
  } catch (error) {
    next(error);
  }
};