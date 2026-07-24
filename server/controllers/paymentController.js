const Payment = require('../models/Payment');
const InstallmentPlan = require('../models/InstallmentPlan');
const { logAction } = require('../middleware/auditLogger');

// @desc    Record a new payment (Manual Month Selection with True Rollover)
// @route   POST /api/payments
// @access  Private
exports.recordPayment = async (req, res, next) => {
  try {
    const { planId, amountPaid, method, scheduleIndex } = req.body;

    const plan = await InstallmentPlan.findById(planId);
    if (!plan) {
      res.status(404);
      throw new Error('Installment plan not found');
    }

    if (plan.status === 'completed') {
      res.status(400);
      throw new Error('This installment plan is already fully paid.');
    }

    const paymentAmount = Number(amountPaid);
    
    // 1. Subtract from overall remaining balance
    plan.remainingBalance -= paymentAmount;
    if (plan.remainingBalance < 0) plan.remainingBalance = 0;

    // 2. Apply payment to the SPECIFIC month selected by staff
    if (scheduleIndex !== undefined && plan.schedule[scheduleIndex]) {
      const entry = plan.schedule[scheduleIndex];
      entry.paidAmount = (entry.paidAmount || 0) + paymentAmount;

      if (entry.paidAmount >= entry.amountDue) {
        // FULLY PAID OR OVERPAID
        entry.status = 'paid';
        let overage = parseFloat((entry.paidAmount - entry.amountDue).toFixed(2));
        entry.paidAmount = entry.amountDue; // Cap it for clean history

        // If they overpaid, apply the extra money to the NEXT unpaid months
        if (overage > 0) {
          for (let i = scheduleIndex + 1; i < plan.schedule.length; i++) {
            if (overage <= 0) break;
            const nextEntry = plan.schedule[i];
            
            if (nextEntry.status !== 'paid') {
              nextEntry.paidAmount = (nextEntry.paidAmount || 0) + overage;
              
              if (nextEntry.paidAmount >= nextEntry.amountDue) {
                // The overage was enough to completely pay the next month too!
                nextEntry.status = 'paid';
                overage = parseFloat((nextEntry.paidAmount - nextEntry.amountDue).toFixed(2));
                nextEntry.paidAmount = nextEntry.amountDue;
              } else {
                // The overage acts as a partial payment for the next month
                nextEntry.status = 'pending'; 
                overage = 0; // All overage consumed
              }
            }
          }
        }
      } else {
        // UNDERPAID: Keep the month as pending, just record the partial payment.
        // Do NOT mark it as paid, and do NOT change the amount due for other months.
        entry.status = 'pending';
      }
    }

    // 3. If overall balance is 0, mark plan as completed
    if (plan.remainingBalance === 0) {
      plan.status = 'completed';
      plan.schedule.forEach(entry => {
        if (entry.status !== 'paid') {
          entry.status = 'paid';
          entry.paidAmount = entry.amountDue;
        }
      });
    }

    await plan.save();

    // 4. Create Payment history record
    const payment = await Payment.create({
      planId,
      amountPaid: paymentAmount,
      method: method || 'cash',
      receivedBy: req.user.id,
    });

    await logAction(req.user.id, 'create', 'Payment', payment._id);

    res.status(201).json(payment);

  } catch (error) {
    next(error);
  }
};

// @desc    Get payment history for a specific plan
// @route   GET /api/payments/:planId
// @access  Private
exports.getPaymentsByPlan = async (req, res, next) => {
  try {
    const payments = await Payment.find({ planId: req.params.planId })
      .populate('receivedBy', 'name')
      .sort({ paymentDate: 1 });
      
    res.status(200).json(payments);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all payments (for the Payments page)
// @route   GET /api/payments
// @access  Private
exports.getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate({
        path: 'planId',
        populate: {
          path: 'saleId',
          populate: [
            { path: 'customerId', select: 'name phone' },
            { 
              path: 'items.stockUnitId', 
              populate: { path: 'productId', select: 'name brand' } 
            }
          ]
        }
      })
      .populate('receivedBy', 'name')
      .sort({ paymentDate: -1 });
      
    res.status(200).json(payments);
  } catch (error) {
    next(error);
  }
};