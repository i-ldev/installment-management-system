const mongoose = require('mongoose');

const stockUnitSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  variantIndex: {
    type: Number,
    required: true,
  },
  imei: { // Primary IMEI (Compulsory)
    type: String,
    required: [true, 'Please add the primary IMEI number'],
    unique: true,
    trim: true,
  },
  imei2: { // Secondary IMEI (Optional)
    type: String,
    trim: true,
    sparse: true, // Allows multiple nulls, but must be unique if provided
  },
  status: {
    type: String,
    enum: ['in-stock', 'sold'],
    default: 'in-stock',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('StockUnit', stockUnitSchema);