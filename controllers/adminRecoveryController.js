const Staff = require('../models/Staff');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sendOTPEmail, sendPasswordResetConfirmation } = require('../utils/emailService');
const { sendOTPSMS } = require('../utils/smsService');

// Store OTP temporarily (in production, use Redis or database)
const otpStore = new Map();

// Predefined admin credentials (from environment variables)
const ADMIN_EMAIL = process.env.ADMIN_RECOVERY_EMAIL || process.env.ADMIN_EMAIL || 'admin@ihpms.com';
const ADMIN_MOBILE = process.env.ADMIN_RECOVERY_MOBILE || process.env.ADMIN_PHONE || '+911234567890';

// Helper: Generate OTP
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

// Helper: Send OTP via Email or SMS
const sendOTP = async (type, value, otp, purpose = 'password_reset') => {
  try {
    console.log(`📨 Sending OTP to ${type}: ${value}`);
    
    if (type === 'email') {
      const emailSent = await sendOTPEmail(value, otp, purpose);
      if (!emailSent) {
        console.warn('⚠️ Email service unavailable. OTP logged to console.');
      }
      return emailSent;
    } else if (type === 'mobile') {
      const smsSent = await sendOTPSMS(value, otp, purpose);
      if (!smsSent) {
        console.warn('⚠️ SMS service unavailable. OTP logged to console.');
      }
      return smsSent;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error sending OTP via ${type}:`, error.message);
    // Log OTP to console as fallback
    console.log(`🔐 [FALLBACK] OTP for ${type} ${value}: ${otp}`);
    return false;
  }
};

// Step 1: Verify admin identity and send OTP
exports.verifyAdminIdentity = async (req, res) => {
  try {
    const { verificationType, value } = req.body;

    // Validate input
    if (!verificationType || !value) {
      return res.status(400).json({
        success: false,
        error: 'Verification type and value are required'
      });
    }

    // Verify against predefined admin credentials
    let isValid = false;
    
    if (verificationType === 'email') {
      isValid = value.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    } else if (verificationType === 'mobile') {
      isValid = value === ADMIN_MOBILE;
    }

    if (!isValid) {
      // Log unauthorized attempt
      console.warn(`⚠️ Unauthorized admin verification attempt: ${verificationType} = ${value}`);
      
      return res.status(403).json({
        success: false,
        error: 'Unauthorized admin verification attempt. Invalid credentials.'
      });
    }

    // Generate OTP
    const otp = generateOTP();
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + (10 * 60 * 1000); // 10 minutes

    // Store OTP
    otpStore.set(verificationToken, {
      otp,
      verificationType,
      value,
      expiresAt,
      attempts: 0
    });

    // Send OTP
    await sendOTP(verificationType, value, otp, 'account_creation');

    // Log for audit
    console.log(`✅ Admin identity verified. OTP sent to ${verificationType}: ${value}`);

    res.json({
      success: true,
      message: `OTP sent to your ${verificationType}`,
      verificationToken
    });

  } catch (error) {
    console.error('❌ Error in verifyAdminIdentity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify identity'
    });
  }
};

// Step 2: Verify OTP
exports.verifyOTP = async (req, res) => {
  try {
    const { verificationToken, otp } = req.body;

    // Validate input
    if (!verificationToken || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Verification token and OTP are required'
      });
    }

    // Get OTP data
    const otpData = otpStore.get(verificationToken);

    if (!otpData) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification token'
      });
    }

    // Check expiry
    if (Date.now() > otpData.expiresAt) {
      otpStore.delete(verificationToken);
      return res.status(400).json({
        success: false,
        error: 'OTP has expired. Please request a new one.'
      });
    }

    // Check attempts
    if (otpData.attempts >= 5) {
      otpStore.delete(verificationToken);
      return res.status(400).json({
        success: false,
        error: 'Maximum OTP attempts exceeded'
      });
    }

    // Verify OTP
    if (otpData.otp !== otp) {
      otpData.attempts += 1;
      otpStore.set(verificationToken, otpData);
      
      return res.status(400).json({
        success: false,
        error: `Invalid OTP. ${5 - otpData.attempts} attempts remaining.`
      });
    }

    // Mark OTP as verified
    otpData.verified = true;
    otpStore.set(verificationToken, otpData);

    console.log(`✅ OTP verified successfully for admin recovery`);

    res.json({
      success: true,
      message: 'OTP verified successfully'
    });

  } catch (error) {
    console.error('❌ Error in verifyOTP:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify OTP'
    });
  }
};

// Step 3: Recreate admin account
exports.recreateAdminAccount = async (req, res) => {
  try {
    const { verificationToken, username, firstName, lastName, password, email, phone } = req.body;

    // Validate input
    if (!verificationToken || !username || !firstName || !lastName || !password || !email || !phone) {
      return res.status(400).json({
        success: false,
        error: 'All fields are required (username, firstName, lastName, password, email, phone)'
      });
    }

    // Verify OTP was verified
    const otpData = otpStore.get(verificationToken);

    if (!otpData || !otpData.verified) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized. Please complete OTP verification first.'
      });
    }

    // Password validation
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 8 characters long'
      });
    }

    // Find and delete all existing admin accounts
    const deletedAdmins = await Staff.deleteMany({ role: 'admin' });
    console.log(`🗑️ Deleted ${deletedAdmins.deletedCount} old admin account(s)`);

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new admin account
    const newAdmin = await Staff.create({
      username,
      firstName,
      lastName,
      name: `${firstName} ${lastName}`, // For backward compatibility
      password: hashedPassword,
      email,
      phone,
      role: 'admin',
      isActive: true
    });

    // Clear OTP data
    otpStore.delete(verificationToken);

    // Send confirmation email if email is provided
    if (email) {
      await sendPasswordResetConfirmation(email, username);
    }

    // Log for audit
    console.log(`✅ New admin account created successfully`);
    console.log(`   Username: ${username}`);
    console.log(`   Name: ${firstName} ${lastName}`);
    console.log(`   Email: ${email}`);
    console.log(`   Phone: ${phone}`);

    // TODO: Log to audit trail
    // await createAuditLog({
    //   action: 'ADMIN_ACCOUNT_RECREATED',
    //   userId: newAdmin._id,
    //   details: {
    //     username,
    //     email,
    //     phone,
    //     oldAccountsDeleted: deletedAdmins.deletedCount
    //   }
    // });

    res.json({
      success: true,
      message: 'Admin account created successfully',
      admin: {
        id: newAdmin._id,
        username: newAdmin.username,
        firstName: newAdmin.firstName,
        lastName: newAdmin.lastName,
        email: newAdmin.email,
        role: newAdmin.role
      }
    });

  } catch (error) {
    console.error('❌ Error in recreateAdminAccount:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'Username or email already exists'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create admin account'
    });
  }
};

// Cleanup expired OTPs periodically
setInterval(() => {
  const now = Date.now();
  for (const [token, data] of otpStore.entries()) {
    if (now > data.expiresAt) {
      otpStore.delete(token);
    }
  }
}, 60000); // Clean every minute

module.exports = exports;
