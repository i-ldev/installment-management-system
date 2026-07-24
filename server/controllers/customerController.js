const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const InstallmentPlan = require('../models/InstallmentPlan');

// @desc    Get customer summary for KPI cards
// @route   GET /api/customers/summary
// @access  Private
exports.getCustomerSummary = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const calcGrowth = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    // Use $ne: true to include older customers who don't have the field yet
    const totalCustomers = await Customer.countDocuments({ isDeleted: { $ne: true } });
    const totalLastMonth = await Customer.countDocuments({ isDeleted: { $ne: true }, createdAt: { $lt: startOfMonth } });

    const newThisMonth = await Customer.countDocuments({ isDeleted: { $ne: true }, createdAt: { $gte: startOfMonth } });
    const newLastMonth = await Customer.countDocuments({ isDeleted: { $ne: true }, createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } });

    const activePlans = await InstallmentPlan.find({ status: 'active' }).distinct('saleId');
    const activeSales = await Sale.find({ _id: { $in: activePlans } }).populate('customerId');
    
    // FIX: Use a Set to count UNIQUE customer IDs instead of counting sales
    const activeCustomerIds = new Set();
    activeSales.forEach(s => {
      if (s.customerId && s.customerId.isDeleted !== true) {
        activeCustomerIds.add(String(s.customerId._id));
      }
    });
    const activeCount = activeCustomerIds.size;

    const inactiveCount = totalCustomers - activeCount;

    res.status(200).json({
      totalCustomers,
      totalCustomersGrowth: calcGrowth(totalCustomers, totalLastMonth),
      newThisMonth,
      newThisMonthGrowth: calcGrowth(newThisMonth, newLastMonth),
      activeCount,
      inactiveCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all customers (with optional search)
// @route   GET /api/customers
// @access  Private
exports.getCustomers = async (req, res, next) => {
  try {
    // Use $ne: true so older customers (without the field) still show up
    let query = { isDeleted: { $ne: true } };
    
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      query.$or = [
        { name: searchRegex },
        { phone: searchRegex },
        { cnic: searchRegex }
      ];
    }

    const customers = await Customer.find(query).sort({ createdAt: -1 });
    res.status(200).json(customers);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single customer by ID
// @route   GET /api/customers/:id
// @access  Private
exports.getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }
    res.status(200).json(customer);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new customer
// @route   POST /api/customers
// @access  Private
exports.createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json(customer);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a customer
// @route   PUT /api/customers/:id
// @access  Private
exports.updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true, runValidators: true }
    );
    
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }
    res.status(200).json(customer);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a customer (Rule: Cannot delete if they have sales)
// @route   DELETE /api/customers/:id
// @access  Private/Admin
exports.deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }

    // NEW: Check if customer has existing sales
    const existingSale = await Sale.findOne({ customerId: req.params.id });
    if (existingSale) {
      res.status(400);
      throw new Error('Cannot delete a customer with existing sales. Please edit their details instead.');
    }

    // If no sales, permanently delete them from the database
    await Customer.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Customer permanently deleted' });
  } catch (error) {
    next(error);
  }
};