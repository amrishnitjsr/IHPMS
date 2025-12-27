const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { protect, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const {
  getActiveAlerts,
  runAnomalyDetection,
  suspendWardBoy,
  checkWardBoyAnomalyHistory,
} = require('../utils/anomalyDetection');
const {
  getAuditTrail,
  getAuditStats
} = require('../utils/auditTrail');
const Transaction = require('../models/Transaction');
const Staff = require('../models/Staff');
const { sendAdminAlert } = require('../utils/websocket');

/**
 * @route   GET /api/admin/alerts
 * @desc    Get all active anomaly alerts
 * @access  Private/Admin
 */
router.get(
  '/alerts',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const alerts = await getActiveAlerts();

    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
    });
  })
);

/**
 * @route   POST /api/admin/scan-anomalies
 * @desc    Manually trigger anomaly detection scan
 * @access  Private/Admin
 */
router.post(
  '/scan-anomalies',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const result = await runAnomalyDetection();

    res.status(200).json({
      success: true,
      message: 'Anomaly detection scan completed',
      data: result,
    });
  })
);

/**
 * @route   GET /api/admin/ward-boy/:id/anomalies
 * @desc    Get anomaly history for a specific ward boy
 * @access  Private/Admin
 */
router.get(
  '/ward-boy/:id/anomalies',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const wardBoyId = req.params.id;

    // Verify ward boy exists
    const wardBoy = await Staff.findById(wardBoyId);
    if (!wardBoy) {
      return res.status(404).json({
        success: false,
        error: 'Ward boy not found',
      });
    }

    if (wardBoy.role !== 'WardBoy') {
      return res.status(400).json({
        success: false,
        error: 'Staff member is not a ward boy',
      });
    }

    const history = await checkWardBoyAnomalyHistory(wardBoyId);

    res.status(200).json({
      success: true,
      wardBoy: {
        id: wardBoy._id,
        name: wardBoy.name,
        staffId: wardBoy.staffId,
        isActive: wardBoy.isActive,
        isSuspended: wardBoy.isSuspended(),
        suspensionReason: wardBoy.getSuspensionReason(),
      },
      data: history,
    });
  })
);

/**
 * @route   POST /api/admin/ward-boy/:id/suspend
 * @desc    Manually suspend a ward boy
 * @access  Private/Admin
 */
router.post(
  '/ward-boy/:id/suspend',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const wardBoyId = req.params.id;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        error: 'Suspension reason is required',
      });
    }

    // Verify ward boy exists
    const wardBoy = await Staff.findById(wardBoyId);
    if (!wardBoy) {
      return res.status(404).json({
        success: false,
        error: 'Ward boy not found',
      });
    }

    if (wardBoy.role !== 'WardBoy') {
      return res.status(400).json({
        success: false,
        error: 'Staff member is not a ward boy',
      });
    }

    if (!wardBoy.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Ward boy is already suspended',
      });
    }

    // Suspend the ward boy
    const suspendedStaff = await suspendWardBoy(
      wardBoyId,
      `Manual suspension by Admin: ${reason}`
    );

    // Send WebSocket alert
    sendAdminAlert({
      type: 'WARD_BOY_SUSPENDED',
      severity: 'CRITICAL',
      wardBoy: {
        id: suspendedStaff._id,
        name: suspendedStaff.name,
        staffId: suspendedStaff.staffId,
      },
      reason: reason,
      suspendedBy: `Admin: ${req.user.name}`,
      message: `Ward Boy ${suspendedStaff.name} (${suspendedStaff.staffId}) has been manually suspended by Admin.`,
    });

    res.status(200).json({
      success: true,
      message: 'Ward boy suspended successfully',
      data: suspendedStaff,
    });
  })
);

/**
 * @route   POST /api/admin/ward-boy/:id/reactivate
 * @desc    Reactivate a suspended ward boy
 * @access  Private/Admin
 */
router.post(
  '/ward-boy/:id/reactivate',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const wardBoyId = req.params.id;

    // Verify ward boy exists
    const wardBoy = await Staff.findById(wardBoyId);
    if (!wardBoy) {
      return res.status(404).json({
        success: false,
        error: 'Ward boy not found',
      });
    }

    if (wardBoy.role !== 'WardBoy') {
      return res.status(400).json({
        success: false,
        error: 'Staff member is not a ward boy',
      });
    }

    if (wardBoy.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Ward boy is already active',
      });
    }

    // Reactivate the ward boy
    wardBoy.isActive = true;
    wardBoy.suspensionDetails = {
      suspendedAt: null,
      reason: null,
      suspendedBy: null,
    };
    await wardBoy.save();

    // Send notification
    sendAdminAlert({
      type: 'WARD_BOY_REACTIVATED',
      severity: 'INFO',
      wardBoy: {
        id: wardBoy._id,
        name: wardBoy.name,
        staffId: wardBoy.staffId,
      },
      reactivatedBy: `Admin: ${req.user.name}`,
      message: `Ward Boy ${wardBoy.name} (${wardBoy.staffId}) has been reactivated.`,
    });

    res.status(200).json({
      success: true,
      message: 'Ward boy reactivated successfully',
      data: wardBoy,
    });
  })
);

/**
 * @route   GET /api/admin/suspended-staff
 * @desc    Get list of all suspended staff members
 * @access  Private/Admin
 */
router.get(
  '/suspended-staff',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const suspendedStaff = await Staff.find({
      isActive: false,
      'suspensionDetails.suspendedAt': { $ne: null },
    }).select('-passwordHash');

    res.status(200).json({
      success: true,
      count: suspendedStaff.length,
      data: suspendedStaff,
    });
  })
);

/**
 * @route   GET /api/admin/dashboard-stats
 * @desc    Get admin dashboard statistics
 * @access  Private/Admin
 */
router.get(
  '/dashboard-stats',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    // Get active alerts
    const alerts = await getActiveAlerts();

    // Get suspended staff count
    const suspendedCount = await Staff.countDocuments({
      isActive: false,
      'suspensionDetails.suspendedAt': { $ne: null },
    });

    // Get unverified transactions in last 24 hours
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentUnverified = await Transaction.countDocuments({
      timestamp: { $gte: last24Hours },
      deliveryStatus: 'In-Transit',
    });

    // Get total transactions today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const totalToday = await Transaction.countDocuments({
      timestamp: { $gte: startOfDay },
    });

    const verifiedToday = await Transaction.countDocuments({
      timestamp: { $gte: startOfDay },
      deliveryStatus: 'Delivered',
    });

    res.status(200).json({
      success: true,
      data: {
        activeAlerts: alerts.length,
        suspendedStaff: suspendedCount,
        recentUnverified: recentUnverified,
        todayStats: {
          total: totalToday,
          verified: verifiedToday,
          pending: totalToday - verifiedToday,
        },
        criticalAlerts: alerts.filter((a) => a.severity === 'CRITICAL').length,
      },
    });
  })
);

/**
 * @route   GET /api/admin/audit-trail
 * @desc    Get comprehensive audit trail with color coding
 * @access  Private/Admin
 */
router.get(
  '/audit-trail',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const { timeRange = '24h', type = 'all', limit = 100 } = req.query;

    // Convert timeRange to dates
    let startDate;
    switch (timeRange) {
      case '1h':
        startDate = new Date(Date.now() - 60 * 60 * 1000);
        break;
      case '24h':
        startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    }

    const auditTrail = await getAuditTrail({
      startDate,
      endDate: new Date(),
      type,
      limit: parseInt(limit),
    });

    res.status(200).json({
      success: true,
      count: auditTrail.length,
      data: auditTrail,
    });
  })
);

/**
 * @route   GET /api/admin/audit-stats
 * @desc    Get audit statistics for dashboard
 * @access  Private/Admin
 */
router.get(
  '/audit-stats',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const { timeRange = '24h' } = req.query;

    const stats = await getAuditStats(timeRange);

    res.status(200).json({
      success: true,
      data: stats,
    });
  })
);

// ===================================
// USER MANAGEMENT ROUTES (Admin Only)
// ===================================

/**
 * @route   GET /api/admin/users
 * @desc    Get all users (admin only)
 * @access  Private/Admin
 */
router.get('/users', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const users = await Staff.find()
    .select('-password')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    data: users
  });
}));

/**
 * @route   POST /api/admin/users
 * @desc    Create new user (admin only)
 * @access  Private/Admin
 */
router.post('/users', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { username, email, password, firstName, lastName, phone, role } = req.body;

  // Check if user exists
  const existingUser = await Staff.findOne({ 
    $or: [{ username }, { email }] 
  });

  if (existingUser) {
    return res.status(400).json({
      success: false,
      error: 'User with this username or email already exists'
    });
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create user
  const user = await Staff.create({
    username,
    email,
    password: hashedPassword,
    firstName,
    lastName,
    phone,
    role,
    isActive: true,
    createdBy: req.user._id
  });

  // Remove password from response
  const userResponse = user.toObject();
  delete userResponse.password;

  res.status(201).json({
    success: true,
    data: userResponse,
    message: 'User created successfully'
  });
}));

/**
 * @route   PUT /api/admin/users/:id
 * @desc    Update user (admin only)
 * @access  Private/Admin
 */
router.put('/users/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, role, isActive } = req.body;

  let user = await Staff.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Don't allow admin to deactivate themselves
  if (user._id.toString() === req.user._id.toString() && isActive === false) {
    return res.status(400).json({
      success: false,
      error: 'Cannot deactivate your own account'
    });
  }

  // Update fields
  user.firstName = firstName || user.firstName;
  user.lastName = lastName || user.lastName;
  user.email = email || user.email;
  user.phone = phone || user.phone;
  user.role = role || user.role;
  if (typeof isActive !== 'undefined') {
    user.isActive = isActive;
  }

  await user.save();

  // Remove password from response
  const userResponse = user.toObject();
  delete userResponse.password;

  res.status(200).json({
    success: true,
    data: userResponse,
    message: 'User updated successfully'
  });
}));

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete user (admin only)
 * @access  Private/Admin
 */
router.delete('/users/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const user = await Staff.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Don't allow admin to delete themselves
  if (user._id.toString() === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete your own account'
    });
  }

  // Don't allow deleting other admins
  if (user.role === 'admin') {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete admin accounts'
    });
  }

  await Staff.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: 'User deleted successfully'
  });
}));

/**
 * @route   PUT /api/admin/users/:id/reset-password
 * @desc    Reset user password (admin only)
 * @access  Private/Admin
 */
router.put('/users/:id/reset-password', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 6 characters'
    });
  }

  const user = await Staff.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successfully'
  });
}));

module.exports = router;
