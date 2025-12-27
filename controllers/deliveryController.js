const asyncHandler = require('../middleware/asyncHandler');
const Transaction = require('../models/Transaction');

/**
 * @desc    Verify OTP and confirm medicine delivery by nurse
 * @route   PUT /api/verify-delivery/:transactionId
 * @access  Private (Nurse only)
 */
exports.verifyDelivery = asyncHandler(async (req, res) => {
  const { transactionId } = req.params;
  const { otp } = req.body;

  // Validate OTP provided
  if (!otp) {
    return res.status(400).json({
      success: false,
      error: 'Please provide OTP',
    });
  }

  // Find transaction
  const transaction = await Transaction.findById(transactionId)
    .populate('patientId', 'UHID name bedNumber')
    .populate('medicineId', 'medicineName mg barcode')
    .populate('wardBoyId', 'name phone')
    .populate('nurseId', 'name phone');

  if (!transaction) {
    return res.status(404).json({
      success: false,
      error: 'Transaction not found',
    });
  }

  // Verify that the logged-in nurse is the assigned nurse
  if (transaction.nurseId._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      error: 'You are not authorized to verify this delivery',
      assignedNurse: transaction.nurseId.name,
    });
  }

  // Check if already delivered
  if (transaction.deliveryStatus === 'Delivered') {
    return res.status(400).json({
      success: false,
      error: 'Medicine already delivered and verified',
      deliveredAt: transaction.deliveredAt,
    });
  }

  // Check if transaction is returned
  if (transaction.deliveryStatus === 'Returned') {
    return res.status(400).json({
      success: false,
      error: 'Transaction was returned',
      returnReason: transaction.returnReason,
      returnedAt: transaction.returnedAt,
    });
  }

  // Verify OTP
  try {
    // Check if OTP is already verified
    if (transaction.otp.isVerified) {
      return res.status(400).json({
        success: false,
        error: 'OTP already verified',
      });
    }

    // Check if OTP is expired
    if (transaction.isOtpExpired) {
      return res.status(400).json({
        success: false,
        error: 'OTP has expired',
        expiredAt: transaction.otp.expiresAt,
        message: 'Please request a new OTP',
      });
    }

    // Verify OTP code
    if (transaction.otp.code !== otp.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP',
        message: 'The OTP entered does not match',
      });
    }

    // Mark OTP as verified
    transaction.otp.isVerified = true;
    await transaction.save();

    // Mark as delivered
    await transaction.markDelivered();

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully. Medicine delivery confirmed.',
      data: {
        transaction: {
          id: transaction._id,
          patient: {
            UHID: transaction.patientId.UHID,
            name: transaction.patientId.name,
            bedNumber: transaction.patientId.bedNumber,
          },
          medicine: {
            name: transaction.medicineId.medicineName,
            mg: transaction.medicineId.mg,
            quantity: transaction.quantity,
          },
          wardBoy: {
            name: transaction.wardBoyId.name,
            phone: transaction.wardBoyId.phone,
          },
          nurse: {
            name: transaction.nurseId.name,
          },
          deliveryStatus: transaction.deliveryStatus,
          deliveredAt: transaction.deliveredAt,
          timestamp: transaction.timestamp,
        },
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @desc    Resend OTP (if expired or lost)
 * @route   POST /api/verify-delivery/:transactionId/resend-otp
 * @access  Private (Nurse, StoreKeeper)
 */
exports.resendOTP = asyncHandler(async (req, res) => {
  const { transactionId } = req.params;

  const transaction = await Transaction.findById(transactionId)
    .populate('wardBoyId', 'name phone')
    .populate('nurseId', 'name');

  if (!transaction) {
    return res.status(404).json({
      success: false,
      error: 'Transaction not found',
    });
  }

  // Check if already delivered
  if (transaction.deliveryStatus === 'Delivered') {
    return res.status(400).json({
      success: false,
      error: 'Medicine already delivered',
    });
  }

  // Generate new OTP
  const { generate4DigitOTP, getOTPExpiry } = require('../utils/otp');
  const newOtp = generate4DigitOTP();
  const newExpiry = getOTPExpiry(parseInt(process.env.OTP_EXPIRY_MINUTES) || 15);

  transaction.otp = {
    code: newOtp,
    isVerified: false,
    expiresAt: newExpiry,
  };

  await transaction.save();

  res.status(200).json({
    success: true,
    message: 'New OTP generated successfully',
    data: {
      transactionId: transaction._id,
      wardBoy: {
        name: transaction.wardBoyId.name,
        phone: transaction.wardBoyId.phone,
      },
      otp: {
        code: newOtp, // In production, send via SMS
        expiresAt: newExpiry,
        validFor: `${process.env.OTP_EXPIRY_MINUTES || 15} minutes`,
      },
    },
  });
});

/**
 * @desc    Mark medicine delivery as returned
 * @route   PUT /api/verify-delivery/:transactionId/return
 * @access  Private (Nurse, WardBoy)
 */
exports.returnMedicine = asyncHandler(async (req, res) => {
  const { transactionId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({
      success: false,
      error: 'Please provide reason for return',
    });
  }

  const transaction = await Transaction.findById(transactionId)
    .populate('patientId', 'UHID name bedNumber')
    .populate('medicineId', 'medicineName mg barcode');

  if (!transaction) {
    return res.status(404).json({
      success: false,
      error: 'Transaction not found',
    });
  }

  // Check if already delivered
  if (transaction.deliveryStatus === 'Delivered') {
    return res.status(400).json({
      success: false,
      error: 'Cannot return delivered medicine',
    });
  }

  // Mark as returned
  await transaction.markReturned(reason);

  // Add stock back to inventory
  const Inventory = require('../models/Inventory');
  const medicine = await Inventory.findById(transaction.medicineId);

  if (medicine) {
    await medicine.addStock(transaction.quantity);
  }

  res.status(200).json({
    success: true,
    message: 'Medicine marked as returned and added back to inventory',
    data: {
      transaction: {
        id: transaction._id,
        patient: {
          UHID: transaction.patientId.UHID,
          name: transaction.patientId.name,
        },
        medicine: {
          name: transaction.medicineId.medicineName,
          quantity: transaction.quantity,
        },
        deliveryStatus: transaction.deliveryStatus,
        returnReason: transaction.returnReason,
        returnedAt: transaction.returnedAt,
      },
      inventory: {
        currentStock: medicine ? medicine.currentStock : 'N/A',
      },
    },
  });
});

/**
 * @desc    Get pending verifications for nurse
 * @route   GET /api/verify-delivery/pending
 * @access  Private (Nurse)
 */
exports.getPendingVerifications = asyncHandler(async (req, res) => {
  const nurseId = req.user._id;

  const pendingVerifications = await Transaction.findPendingVerificationsByNurse(
    nurseId
  );

  res.status(200).json({
    success: true,
    count: pendingVerifications.length,
    data: pendingVerifications,
  });
});

/**
 * @desc    Get delivery statistics
 * @route   GET /api/verify-delivery/stats
 * @access  Private
 */
exports.getDeliveryStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  let dateFilter = {};
  if (startDate && endDate) {
    dateFilter = {
      timestamp: {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      },
    };
  }

  const stats = await Transaction.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: '$deliveryStatus',
        count: { $sum: 1 },
        totalQuantity: { $sum: '$quantity' },
      },
    },
  ]);

  const expiredOtps = await Transaction.findExpiredOtps();

  res.status(200).json({
    success: true,
    data: {
      deliveryStats: stats,
      expiredOtpsCount: expiredOtps.length,
      summary: {
        inTransit: stats.find((s) => s._id === 'In-Transit')?.count || 0,
        delivered: stats.find((s) => s._id === 'Delivered')?.count || 0,
        returned: stats.find((s) => s._id === 'Returned')?.count || 0,
      },
    },
  });
});
