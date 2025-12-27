const express = require('express');
const router = express.Router();
const {
  addStockInward,
  approveStockInward,
  getPendingApprovals,
  getStockInwardHistory,
} = require('../controllers/stockController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication and StoreKeeper role
router.use(protect);
router.use(authorize('StoreKeeper', 'admin'));

router.post('/', addStockInward);
router.put('/:id/approve', approveStockInward);
router.get('/pending', getPendingApprovals);
router.get('/history', getStockInwardHistory);

module.exports = router;
