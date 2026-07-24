const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  dueDate: { type: Date, required: true },
  amountDue: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, default: 0, min: 0 }, // NEW: Track paid amount for this specific month
  status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' },
});

const installmentPlanSchema = new mongoose.Schema({
  saleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', required: true, unique: true },
  downPayment: { type: Number, required: true, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  remainingBalance: { type: Number, required: true, min: 0 },
  durationMonths: { type: Number, required: true, min: 1 },
  monthlyAmount: { type: Number, required: true, min: 0 },
  finalDueDate: { type: Date, required: true },
  status: { type: String, enum: ['active', 'completed', 'defaulted'], default: 'active' },
  guarantor: {
    name: { type: String, trim: true },
    cnic: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
  },
  schedule: [scheduleSchema],
}, {
  timestamps: true,
});

module.exports = mongoose.model('InstallmentPlan', installmentPlanSchema);