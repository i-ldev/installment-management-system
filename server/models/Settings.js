const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  downPaymentPercent: {
    type: Number,
    required: true,
    default: 20, // 20%
    min: 0,
    max: 100,
  },
  maxDurationMonths: {
    type: Number,
    required: true,
    default: 12,
    min: 1,
  },
  lateFeeAmount: {
    type: Number,
    required: true,
    default: 10, // Rs 10
    min: 0,
  },
  currency: {
    type: String,
    default: 'PKR',
  },
  // NEW: Toggle Preferences
  allowEarlyPayment: {
    type: Boolean,
    default: true,
  },
  requireGuarantor: {
    type: Boolean,
    default: true,
  },
  autoMarkOverdue: {
    type: Boolean,
    default: true,
  },
  enableWhatsappNotifications: {
    type: Boolean,
    default: false,
  }
});

module.exports = mongoose.model('Settings', settingsSchema);