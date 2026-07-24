const express = require('express');
const {
  getStockUnits,
  createStockUnit,
  bulkCreateStockUnits,
  updateStockUnit, // NEW
  deleteStockUnit,
} = require('../controllers/stockUnitController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getStockUnits)
  .post(createStockUnit);

router.route('/bulk').post(bulkCreateStockUnits);

router.route('/:id')
  .put(updateStockUnit) // NEW
  .delete(deleteStockUnit);

module.exports = router;