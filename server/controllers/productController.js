const Product = require('../models/Product');
const { logAction } = require('../middleware/auditLogger'); // ADD THIS

// @desc    Get all products
// @route   GET /api/products
// @access  Private
exports.getProducts = async (req, res, next) => {
  try {
    let query = {};
    if (req.query.search) {
      query.name = new RegExp(req.query.search, 'i');
    }
    const products = await Product.find(query).sort({ createdAt: -1 });
    
    res.status(200).json(products);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Private
exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Private
exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    await logAction(req.user.id, 'create', 'Product', product._id); // ADD THIS
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true, runValidators: true }
    );
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }
    await logAction(req.user.id, 'update', 'Product', product._id); // ADD THIS
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }
    await logAction(req.user.id, 'delete', 'Product', product._id); // ADD THIS  
    res.status(200).json({ message: 'Product removed' });
  } catch (error) {
    next(error);
  }
};