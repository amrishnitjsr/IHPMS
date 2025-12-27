const Staff = require('../models/Staff');

/**
 * Middleware to check if ward boy is suspended/blocked
 * Use this middleware on routes where ward boys perform actions
 */
const checkWardBoyActive = async (req, res, next) => {
  try {
    // Only apply to ward boys
    if (req.user.role !== 'WardBoy') {
      return next();
    }

    // Check if ward boy is suspended
    const wardBoy = await Staff.findById(req.user._id);

    if (!wardBoy) {
      return res.status(404).json({
        success: false,
        error: 'Staff member not found',
      });
    }

    if (!wardBoy.isActive) {
      const suspensionReason = wardBoy.getSuspensionReason();
      
      return res.status(403).json({
        success: false,
        error: 'Access Denied: Your account has been suspended',
        reason: suspensionReason,
        suspendedAt: wardBoy.suspensionDetails?.suspendedAt,
        message: 'You have been blocked from performing this action. Please contact the administrator.',
      });
    }

    next();
  } catch (error) {
    console.error('Error in checkWardBoyActive middleware:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while verifying access',
    });
  }
};

/**
 * Middleware to check if any staff member is active
 */
const checkStaffActive = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.user._id);

    if (!staff) {
      return res.status(404).json({
        success: false,
        error: 'Staff member not found',
      });
    }

    if (!staff.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    next();
  } catch (error) {
    console.error('Error in checkStaffActive middleware:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while verifying access',
    });
  }
};

module.exports = {
  checkWardBoyActive,
  checkStaffActive,
};
