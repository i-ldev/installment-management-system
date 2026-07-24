const express = require('express');
const {
  createSale,
  updateSale, // NEW
  getSales,
  getSaleById,
} = require('../controllers/saleController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(createSale)
  .get(getSales);

router.route('/:id')
  .put(updateSale) // NEW
  .get(getSaleById);

module.exports = router;