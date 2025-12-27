const express = require('express');
const router = express.Router();
const {
  issueMedicine,
  getPendingDeliveries,
  getIssuanceHistory,
} = require('../controllers/medicineController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Issue medicine - Nurse or StoreKeeper
router.post('/', authorize('Nurse', 'StoreKeeper', 'admin'), issueMedicine);

// Get pending deliveries
router.get('/pending/:wardBoyId', authorize('WardBoy', 'Nurse', 'StoreKeeper', 'admin'), getPendingDeliveries);

// Get issuance history
router.get('/history', authorize('Nurse', 'StoreKeeper', 'Doctor', 'admin'), getIssuanceHistory);

module.exports = router;
