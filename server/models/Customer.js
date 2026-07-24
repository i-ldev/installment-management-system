const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a customer name'],
    trim: true,
  },
  cnic: {
    type: String,
    required: [true, 'Please add a CNIC'],
    unique: true,
    trim: true,
    match: [/^\d{5}-\d{7}-\d{1}$/, 'Please enter a valid CNIC format (e.g., 12345-1234567-1)'],
  },
  phone: {
    type: String,
    required: [true, 'Please add a phone number'],
    trim: true,
  },
  address: {
    type: String,
    trim: true,
  },
  photoPath: {
    type: String,
  },
  isDeleted: { // NEW: Soft Delete Flag
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Customer', customerSchema);