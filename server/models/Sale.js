const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema({
  stockUnitId: { type: mongoose.Schema.Types.ObjectId, ref: 'StockUnit', required: true },
  unitPrice: { type: Number, required: true, min: 0 },
});

const saleSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  saleType: { type: String, enum: ['cash', 'installment'], required: true },
  totalAmount: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  discountReason: { type: String, trim: true },
  tax: { type: Number, default: 0, min: 0 },
  saleDate: { type: Date, default: Date.now },
  items: [saleItemSchema],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Sale', saleSchema);