const StockUnit = require('../models/StockUnit');
const Product = require('../models/Product');

// Helper function to check limit
const checkStockLimit = async (productId, addingCount) => {
  const product = await Product.findById(productId);
  if (product && product.supplier && product.supplier.quantity > 0) {
    const existingCount = await StockUnit.countDocuments({ productId });
    const allowedRemaining = product.supplier.quantity - existingCount;
    
    if (addingCount > allowedRemaining) {
      throw new Error(`Cannot add ${addingCount} IMEI(s). You bought ${product.supplier.quantity} units, and ${existingCount} are already in stock. Only ${allowedRemaining} more allowed.`);
    }
  }
  return true;
};

// @desc    Get all stock units (can filter by productId or status)
// @route   GET /api/stockunits
// @access  Private
exports.getStockUnits = async (req, res, next) => {
  try {
    let query = {};
    
    if (req.query.productId) query.productId = req.query.productId;
    if (req.query.status) query.status = req.query.status;
    if (req.query.search) {
      query.imei = new RegExp(req.query.search, 'i');
    }

    // FIX: Added 'variants' to the populate list so the frontend can see the price and storage!
    const stockUnits = await StockUnit.find(query)
      .populate('productId', 'name brand variants')
      .sort({ createdAt: -1 });
      
    res.status(200).json(stockUnits);
  } catch (error) {
    next(error);
  }
};

// @desc    Add a new stock unit (single IMEI)
// @route   POST /api/stockunits
// @access  Private
exports.createStockUnit = async (req, res, next) => {
  try {
    await checkStockLimit(req.body.productId, 1);
    
    const stockUnit = await StockUnit.create(req.body);
    res.status(201).json(stockUnit);
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk add stock units (multiple IMEIs at once)
// @route   POST /api/stockunits/bulk
// @access  Private
exports.bulkCreateStockUnits = async (req, res, next) => {
  try {
    await checkStockLimit(req.body[0].productId, req.body.length);
    
    const stockUnits = await StockUnit.insertMany(req.body);
    res.status(201).json(stockUnits);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a stock unit (Edit IMEI)
// @route   PUT /api/stockunits/:id
// @access  Private
exports.updateStockUnit = async (req, res, next) => {
  try {
    const { imei, imei2 } = req.body;
    const stockUnit = await StockUnit.findById(req.params.id);
    
    if (!stockUnit) {
      res.status(404);
      throw new Error('Stock unit not found');
    }
    
    stockUnit.imei = imei || stockUnit.imei;
    stockUnit.imei2 = imei2 !== undefined ? imei2 : stockUnit.imei2;
    
    const updatedUnit = await stockUnit.save();
    res.status(200).json(updatedUnit);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a stock unit
// @route   DELETE /api/stockunits/:id
// @access  Private
exports.deleteStockUnit = async (req, res, next) => {
  try {
    const stockUnit = await StockUnit.findByIdAndDelete(req.params.id);
    if (!stockUnit) {
      res.status(404);
      throw new Error('Stock unit not found');
    }
    res.status(200).json({ message: 'Stock unit removed' });
  } catch (error) {
    next(error);
  }
};