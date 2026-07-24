const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  color: { type: String, required: true, trim: true },
  storage: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 }, // Selling Price
  costPrice: { type: Number, required: true, min: 0 }, // Purchase Price (Hidden from staff)
}, { _id: false });

const supplierSchema = new mongoose.Schema({
  name: { type: String, trim: true },
  cnic: { type: String, trim: true }, // NEW: CNIC
  company: { type: String, trim: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  purchaseDate: { type: Date },
  quantity: { type: Number, default: 1 },
  invoiceNumber: { type: String, trim: true }
}, { _id: false });

const specsSchema = new mongoose.Schema({
  processor: { type: String, trim: true },
  ram: { type: String, trim: true },
  display: { type: String, trim: true },
  battery: { type: String, trim: true },
  camera: { type: String, trim: true },
  os: { type: String, trim: true },
}, { _id: false });

const productSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Please add a product name'], trim: true },
  brand: { type: String, trim: true },
  category: { type: String, trim: true },
  condition: {
    type: String,
    enum: ['new', 'refurbished', 'used'],
    default: 'new',
    required: true,
  },
  warranty: { type: String, trim: true },
  variants: [variantSchema],
  supplier: supplierSchema, 
  specifications: specsSchema,
}, {
  timestamps: true,
});

module.exports = mongoose.model('Product', productSchema);