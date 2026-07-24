const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'InstallmentPlan',
    required: true,
  },
  // scheduleIndex REMOVED HERE - we don't need it for flexible payments
  amountPaid: {
    type: Number,
    required: true,
    min: 0,
  },
  method: {
    type: String,
    enum: ['cash', 'card', 'transfer'],
    default: 'cash',
  },
  paymentDate: {
    type: Date,
    default: Date.now,
  },
  receivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Payment', paymentSchema);