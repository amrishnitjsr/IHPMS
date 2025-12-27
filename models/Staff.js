const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  // Legacy field for backward compatibility
  name: {
    type: String,
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  // New fields for user management
  username: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    sparse: true
  },
  firstName: {
    type: String,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    unique: true
  },
  role: {
    type: String,
    enum: {
      values: ['Doctor', 'Nurse', 'StoreKeeper', 'WardBoy', 'admin', 'doctor', 'staff', 'store'],
      message: '{VALUE} is not a valid role'
    },
    required: [true, 'Role is required']
  },
  // Support both old and new password field names
  passwordHash: {
    type: String,
    select: false // Don't include password in queries by default
  },
  password: {
    type: String,
    select: false
  },
  isActive: {
    type: Boolean,
    default: true,
    required: true
  },
  suspensionDetails: {
    suspendedAt: {
      type: Date,
      default: null
    },
    reason: {
      type: String,
      trim: true
    },
    suspendedBy: {
      type: String,
      trim: true
    }
  },
  staffId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  }
}, {
  timestamps: true,
  versionKey: false
});

// Instance method to check if staff is suspended
staffSchema.methods.isSuspended = function() {
  return !this.isActive && this.suspensionDetails && this.suspensionDetails.suspendedAt;
};

// Instance method to get suspension reason
staffSchema.methods.getSuspensionReason = function() {
  if (this.isSuspended()) {
    return this.suspensionDetails.reason || 'No reason provided';
  }
  return null;
};

// Index for efficient role-based queries
staffSchema.index({ role: 1, isActive: 1 });

// Virtual for masked phone number
staffSchema.virtual('maskedPhone').get(function() {
  if (!this.phone) return '';
  return this.phone.slice(0, 2) + '******' + this.phone.slice(-2);
});

// Instance method to check if staff is a doctor
staffSchema.methods.isDoctor = function() {
  return this.role === 'Doctor';
};

// Instance method to check if staff can approve stock
staffSchema.methods.canApproveStock = function() {
  return this.role === 'StoreKeeper' && this.isActive;
};

// Static method to find active staff by role
staffSchema.statics.findActiveByRole = function(role) {
  return this.find({ role, isActive: true });
};

// Static method to get all doctors
staffSchema.statics.getAllDoctors = function() {
  return this.find({ role: 'Doctor', isActive: true });
};

const Staff = mongoose.model('Staff', staffSchema);

module.exports = Staff;
