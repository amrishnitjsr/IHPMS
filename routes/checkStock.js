const express = require('express');
const router = express.Router();
const {
  checkStockLevels,
  getMedicineStock,
  addMedicineToInventory,
  updateMedicine,
} = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Check stock levels - accessible by multiple roles
router.get('/', checkStockLevels);
router.get('/:barcode', getMedicineStock);

// Inventory management - StoreKeeper only
router.post('/inventory', authorize('StoreKeeper', 'admin'), addMedicineToInventory);
router.put('/inventory/:id', authorize('StoreKeeper', 'admin'), updateMedicine);

module.exports = router;
