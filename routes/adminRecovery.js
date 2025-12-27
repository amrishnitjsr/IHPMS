const express = require('express');
const router = express.Router();
const adminRecoveryController = require('../controllers/adminRecoveryController');

// Admin account recovery routes (no authentication required)
router.post('/verify-identity', adminRecoveryController.verifyAdminIdentity);
router.post('/verify-otp', adminRecoveryController.verifyOTP);
router.post('/recreate-account', adminRecoveryController.recreateAdminAccount);

module.exports = router;
