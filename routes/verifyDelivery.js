const express = require('express');
const router = express.Router();
const {
  verifyDelivery,
  resendOTP,
  returnMedicine,
  getPendingVerifications,
  getDeliveryStats,
} = require('../controllers/deliveryController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Verify delivery - Nurse only
router.put('/:transactionId', authorize('Nurse', 'admin'), verifyDelivery);

// Resend OTP - Nurse or StoreKeeper
router.post('/:transactionId/resend-otp', authorize('Nurse', 'StoreKeeper', 'admin'), resendOTP);

// Return medicine - Nurse or WardBoy
router.put('/:transactionId/return', authorize('Nurse', 'WardBoy', 'admin'), returnMedicine);

// Get pending verifications - Nurse only
router.get('/pending', authorize('Nurse', 'admin'), getPendingVerifications);

// Get delivery statistics
router.get('/stats', authorize('Nurse', 'StoreKeeper', 'Doctor', 'admin'), getDeliveryStats);

module.exports = router;
