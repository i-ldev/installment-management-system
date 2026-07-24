const Sale = require('../models/Sale');
const StockUnit = require('../models/StockUnit');
const InstallmentPlan = require('../models/InstallmentPlan');
const Payment = require('../models/Payment');
const generateSchedule = require('../utils/generateSchedule');
const { logAction } = require('../middleware/auditLogger');

// @desc    Create a new sale (Cash or Installment)
// @route   POST /api/sales
// @access  Private
exports.createSale = async (req, res, next) => {
  try {
    const { customerId, items, saleType, discount, tax, downPayment, durationMonths, guarantor } = req.body;

    const subtotal = items.reduce((sum, item) => sum + item.unitPrice, 0);
    const totalAmount = subtotal - (discount || 0) + (tax || 0);

    const stockUnitIds = items.map(item => item.stockUnitId);
    const stockUnits = await StockUnit.find({ _id: { $in: stockUnitIds } });

    if (stockUnits.length !== stockUnitIds.length) {
      res.status(400);
      throw new Error('One or more stock units not found.');
    }

    const soldUnits = stockUnits.filter(unit => unit.status === 'sold');
    if (soldUnits.length > 0) {
      res.status(400);
      throw new Error('One or more items are already sold.');
    }

    const sale = await Sale.create({
      customerId,
      userId: req.user.id,
      saleType,
      totalAmount,
      discount: discount || 0,
      tax: tax || 0,
      items: items.map(item => ({
        stockUnitId: item.stockUnitId,
        unitPrice: item.unitPrice,
      })),
    });

    await logAction(req.user.id, 'create', 'Sale', sale._id);

    await StockUnit.updateMany(
      { _id: { $in: stockUnitIds } },
      { status: 'sold' }
    );

    if (saleType === 'installment') {
      const dp = Number(downPayment) || 0;
      const months = parseInt(durationMonths, 10) || 1;
      
      const remainingAmount = totalAmount - dp;
      if (remainingAmount <= 0) {
        res.status(400);
        throw new Error('Down payment cannot be greater than or equal to total amount.');
      }

      const schedule = generateSchedule(remainingAmount, months);
      const monthlyAmount = schedule[0]?.amountDue || 0;

      const finalDueDate = new Date();
      finalDueDate.setMonth(finalDueDate.getMonth() + months);

      await InstallmentPlan.create({
        saleId: sale._id,
        downPayment: dp,
        totalAmount,
        remainingBalance: remainingAmount,
        durationMonths: months,
        monthlyAmount,
        finalDueDate: finalDueDate,
        guarantor: guarantor || {},
        schedule,
      });
    }

    res.status(201).json(sale);

  } catch (error) {
    next(error);
  }
};

// @desc    Update a sale completely (Edit Mode)
// @route   PUT /api/sales/:id
// @access  Private
exports.updateSale = async (req, res, next) => {
  try {
    const { customerId, items, saleType, discount, tax, downPayment, durationMonths, guarantor } = req.body;
    const sale = await Sale.findById(req.params.id);
    
    if (!sale) {
      res.status(404);
      throw new Error('Sale not found');
    }

    // 1. Revert old stock to in-stock
    const oldStockIds = sale.items.map(i => i.stockUnitId);
    await StockUnit.updateMany({ _id: { $in: oldStockIds } }, { status: 'in-stock' });

    // 2. Mark new stock as sold
    const newStockIds = items.map(item => item.stockUnitId);
    await StockUnit.updateMany({ _id: { $in: newStockIds } }, { status: 'sold' });

    // 3. Update Sale fields
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice, 0);
    const totalAmount = subtotal - (discount || 0) + (tax || 0);

    sale.customerId = customerId;
    sale.saleType = saleType;
    sale.totalAmount = totalAmount;
    sale.discount = discount || 0;
    sale.tax = tax || 0;
    sale.items = items.map(item => ({ stockUnitId: item.stockUnitId, unitPrice: item.unitPrice }));
    await sale.save();

    // 4. Handle Installment Plan
    let plan = await InstallmentPlan.findOne({ saleId: sale._id });
    
    if (saleType === 'installment') {
      const dp = Number(downPayment) || 0;
      const months = parseInt(durationMonths, 10) || 1;
      const remainingAmount = totalAmount - dp;
      
      if (remainingAmount <= 0) {
        res.status(400);
        throw new Error('Down payment cannot be greater than or equal to total amount.');
      }

      const schedule = generateSchedule(remainingAmount, months);
      const monthlyAmount = schedule[0]?.amountDue || 0;
      const finalDueDate = new Date();
      finalDueDate.setMonth(finalDueDate.getMonth() + months);

      if (!plan) {
        plan = new InstallmentPlan({ saleId: sale._id });
      }

      plan.downPayment = dp;
      plan.totalAmount = totalAmount;
      plan.durationMonths = months;
      plan.monthlyAmount = monthlyAmount;
      plan.finalDueDate = finalDueDate;
      plan.guarantor = guarantor || {};
      plan.schedule = schedule;
      plan.status = 'active';

      // FIX: Strictly re-apply payments via waterfall. NO SHORTCUTS.
      const payments = await Payment.find({ planId: plan._id });
      let totalPaidSoFar = payments.reduce((sum, p) => sum + p.amountPaid, 0);
      
      plan.remainingBalance = remainingAmount - totalPaidSoFar;
      if (plan.remainingBalance < 0) plan.remainingBalance = 0;

      let paidToDistribute = totalPaidSoFar;
      for (let i = 0; i < plan.schedule.length; i++) {
        const entry = plan.schedule[i];
        if (paidToDistribute >= entry.amountDue) {
          entry.status = 'paid';
          entry.paidAmount = entry.amountDue;
          paidToDistribute -= entry.amountDue;
        } else if (paidToDistribute > 0) {
          entry.status = 'pending';
          entry.paidAmount = paidToDistribute;
          paidToDistribute = 0;
        } else {
          entry.status = 'pending';
          entry.paidAmount = 0;
        }
      }

      if (plan.remainingBalance === 0) {
        plan.status = 'completed';
      }

      await plan.save();

    } else {
      // If changed to cash, delete plan and payments if exist
      if (plan) {
        await Payment.deleteMany({ planId: plan._id });
        await plan.deleteOne();
      }
    }

    res.status(200).json(sale);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all sales
// @route   GET /api/sales
// @access  Private
exports.getSales = async (req, res, next) => {
  try {
    // Fetch sales and attach the installment plan so frontend can sort by priority
    let sales = await Sale.find()
      .populate('customerId', 'name phone isDeleted')
      .populate('items.stockUnitId', 'imei')
      .sort({ saleDate: -1 })
      .lean(); // Use lean() for faster JS object processing

    const saleIds = sales.map(s => s._id);
    const plans = await InstallmentPlan.find({ saleId: { $in: saleIds } }).lean();
    
    const planMap = {};
    plans.forEach(p => { planMap[p.saleId] = p; });

    sales.forEach(sale => {
      sale.plan = planMap[sale._id] || null;
    });

    res.status(200).json(sales);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single sale by ID (Unified View)
// @route   GET /api/sales/:id
// @access  Private
exports.getSaleById = async (req, res, next) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400);
      throw new Error('Invalid Sale ID format');
    }

    const sale = await Sale.findById(req.params.id)
      .populate('customerId', 'name phone cnic address isDeleted')
      .populate({
        path: 'items.stockUnitId',
        populate: { path: 'productId', select: 'name brand variants' }
      });
      
    if (!sale) {
      res.status(404);
      throw new Error('Sale not found');
    }

    let plan = null;
    let payments = [];
    if (sale.saleType === 'installment') {
      plan = await InstallmentPlan.findOne({ saleId: sale._id });
      if (plan) {
        payments = await Payment.find({ planId: plan._id })
          .populate('receivedBy', 'name')
          .sort({ paymentDate: 1 });
      }
    }

    res.status(200).json({ sale, plan, payments });
  } catch (error) {
    console.error("Error fetching sale by ID:", error);
    next(error);
  }
};