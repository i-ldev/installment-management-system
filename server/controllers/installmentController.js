const InstallmentPlan = require('../models/InstallmentPlan');

// @desc    Get all installment plans
// @route   GET /api/installments
// @access  Private
exports.getPlans = async (req, res, next) => {
  try {
    const plans = await InstallmentPlan.find()
      .populate({
        path: 'saleId',
        populate: { path: 'customerId', select: 'name phone' } // Nested populate to get customer info
      })
      .sort({ createdAt: -1 });
      
    res.status(200).json(plans);
  } catch (error) {
    next(error);
  }
};