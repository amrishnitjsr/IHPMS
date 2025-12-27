const asyncHandler = require('../middleware/asyncHandler');
const Staff = require('../models/Staff');
const bcrypt = require('bcryptjs');
const { generateToken } = require('../utils/jwt');

/**
 * @desc    Register new staff member
 * @route   POST /api/auth/register
 * @access  Public (In production, should be Admin only)
 */
exports.register = asyncHandler(async (req, res) => {
  const { name, phone, role, password } = req.body;

  // Validate input
  if (!name || !phone || !role || !password) {
    return res.status(400).json({
      success: false,
      error: 'Please provide all required fields',
    });
  }

  // Check if staff member already exists
  const existingStaff = await Staff.findOne({ phone });

  if (existingStaff) {
    return res.status(400).json({
      success: false,
      error: 'Staff member with this phone number already exists',
    });
  }

  // Hash password
  const salt = await bcrypt.genSalt(
    parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10
  );
  const passwordHash = await bcrypt.hash(password, salt);

  // Create staff member
  const staff = await Staff.create({
    name,
    phone,
    role,
    passwordHash,
    isActive: true,
  });

  // Generate JWT token
  const token = generateToken(staff._id);

  res.status(201).json({
    success: true,
    message: 'Staff member registered successfully',
    data: {
      staff: {
        id: staff._id,
        name: staff.name,
        phone: staff.phone,
        role: staff.role,
        isActive: staff.isActive,
      },
      token,
    },
  });
});

/**
 * @desc    Login staff member
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = asyncHandler(async (req, res) => {
  const { phone, username, email, password } = req.body;

  // Validate input
  if ((!phone && !username && !email) || !password) {
    return res.status(400).json({
      success: false,
      error: 'Please provide username/email/phone and password',
    });
  }

  // Find staff member by username, email, or phone (include password for verification)
  const query = username 
    ? { username } 
    : email 
    ? { email } 
    : { phone };
  
  const staff = await Staff.findOne(query).select('+passwordHash +password');

  if (!staff) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials',
    });
  }

  // Check if account is active
  if (!staff.isActive) {
    return res.status(401).json({
      success: false,
      error: 'Your account has been deactivated. Please contact administrator.',
    });
  }

  // Verify password (support both passwordHash and password fields)
  const hashToCompare = staff.password || staff.passwordHash;
  if (!hashToCompare) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials',
    });
  }
  
  const isMatch = await bcrypt.compare(password, hashToCompare);

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials',
    });
  }

  // Generate JWT token
  const token = generateToken(staff._id);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: {
      id: staff._id,
      name: staff.name,
      firstName: staff.firstName,
      lastName: staff.lastName,
      username: staff.username,
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      isActive: staff.isActive,
    },
  });
});

/**
 * @desc    Get current logged in staff member
 * @route   GET /api/auth/me
 * @access  Private
 */
exports.getMe = asyncHandler(async (req, res) => {
  const staff = await Staff.findById(req.user._id);

  res.status(200).json({
    success: true,
    data: staff,
  });
});

/**
 * @desc    Update staff profile
 * @route   PUT /api/auth/update-profile
 * @access  Private
 */
exports.updateProfile = asyncHandler(async (req, res) => {
  const fieldsToUpdate = {
    name: req.body.name,
    phone: req.body.phone,
  };

  const staff = await Staff.findByIdAndUpdate(req.user._id, fieldsToUpdate, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: staff,
  });
});

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: 'Please provide current password and new password',
    });
  }

  // Get staff with password
  const staff = await Staff.findById(req.user._id).select('+passwordHash');

  // Verify current password
  const isMatch = await bcrypt.compare(currentPassword, staff.passwordHash);

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      error: 'Current password is incorrect',
    });
  }

  // Hash new password
  const salt = await bcrypt.genSalt(
    parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10
  );
  staff.passwordHash = await bcrypt.hash(newPassword, salt);

  await staff.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
  });
});
