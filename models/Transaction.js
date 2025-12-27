const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'OTP code is required'],
    length: [6, 'OTP must be 6 digits'],
    match: [/^\d{6}$/, 'OTP must be a 6-digit number']
  },
  isVerified: {
    type: Boolean,
    default: false,
    required: true
  },
  expiresAt: {
    type: Date,
    required: [true, 'OTP expiry time is required'],
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'OTP expiry time must be in the future'
    }
  }
}, { _id: false });

const transactionSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient ID is required']
  },
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: [true, 'Medicine ID is required']
  },
  prescriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Prescription',
    required: [true, 'Prescription ID is required']
  },
  wardBoyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: [true, 'Ward boy ID is required']
  },
  nurseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: [true, 'Nurse ID is required']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  otp: {
    type: otpSchema,
    required: [true, 'OTP is required']
  },
  deliveryStatus: {
    type: String,
    enum: {
      values: ['In-Transit', 'Delivered', 'Returned'],
      message: '{VALUE} is not a valid delivery status'
    },
    default: 'In-Transit',
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  },
  deliveredAt: {
    type: Date
  },
  returnedAt: {
    type: Date
  },
  returnReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Return reason cannot exceed 500 characters']
  },
  remarks: {
    type: String,
    trim: true,
    maxlength: [500, 'Remarks cannot exceed 500 characters']
  }
}, {
  timestamps: true,
  versionKey: false
});

// Compound indexes for efficient queries
transactionSchema.index({ patientId: 1, timestamp: -1 });
transactionSchema.index({ wardBoyId: 1, deliveryStatus: 1 });
transactionSchema.index({ nurseId: 1, deliveryStatus: 1 });
transactionSchema.index({ deliveryStatus: 1, timestamp: -1 });
transactionSchema.index({ 'otp.expiresAt': 1 });

// Virtual to check if OTP is expired
transactionSchema.virtual('isOtpExpired').get(function() {
  return this.otp.expiresAt < new Date();
});

// Virtual to check if OTP is valid
transactionSchema.virtual('isOtpValid').get(function() {
  return !this.otp.isVerified && this.otp.expiresAt > new Date();
});

// Pre-save hook to set delivery timestamp
transactionSchema.pre('save', function(next) {
  if (this.isModified('deliveryStatus')) {
    if (this.deliveryStatus === 'Delivered' && !this.deliveredAt) {
      this.deliveredAt = new Date();
    } else if (this.deliveryStatus === 'Returned' && !this.returnedAt) {
      this.returnedAt = new Date();
    }
  }
  next();
});

// Instance method to verify OTP
transactionSchema.methods.verifyOtp = function(otpCode) {
  if (this.otp.isVerified) {
    throw new Error('OTP already verified');
  }
  
  if (this.otp.expiresAt < new Date()) {
    throw new Error('OTP has expired');
  }
  
  if (this.otp.code !== otpCode) {
    throw new Error('Invalid OTP code');
  }
  
  this.otp.isVerified = true;
  return this.save();
};

// Instance method to mark as delivered
transactionSchema.methods.markDelivered = function() {
  if (!this.otp.isVerified) {
    throw new Error('Cannot mark as delivered without OTP verification');
  }
  
  this.deliveryStatus = 'Delivered';
  this.deliveredAt = new Date();
  return this.save();
};

// Instance method to mark as returned
transactionSchema.methods.markReturned = function(reason) {
  this.deliveryStatus = 'Returned';
  this.returnedAt = new Date();
  this.returnReason = reason;
  return this.save();
};

// Static method to generate OTP
transactionSchema.statics.generateOtp = function(expiryMinutes = 15) {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + expiryMinutes);
  
  return {
    code,
    isVerified: false,
    expiresAt
  };
};

// Static method to find in-transit deliveries for ward boy
transactionSchema.statics.findInTransitByWardBoy = function(wardBoyId) {
  return this.find({ wardBoyId, deliveryStatus: 'In-Transit' })
    .populate('patientId', 'UHID name bedNumber')
    .populate('medicineId', 'medicineName mg barcode')
    .populate('nurseId', 'name phone')
    .sort({ timestamp: -1 });
};

// Static method to find pending verifications for nurse
transactionSchema.statics.findPendingVerificationsByNurse = function(nurseId) {
  return this.find({
    nurseId,
    deliveryStatus: 'In-Transit',
    'otp.isVerified': false
  })
    .populate('patientId', 'UHID name bedNumber')
    .populate('medicineId', 'medicineName mg')
    .populate('wardBoyId', 'name phone')
    .sort({ timestamp: -1 });
};

// Static method to find expired OTPs
transactionSchema.statics.findExpiredOtps = function() {
  return this.find({
    deliveryStatus: 'In-Transit',
    'otp.isVerified': false,
    'otp.expiresAt': { $lt: new Date() }
  });
};

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
