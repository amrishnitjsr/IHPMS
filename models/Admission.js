const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema({
  // Unique Identifiers
  admissionId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  
  // Patient Reference
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient ID is required'],
    index: true
  },
  
  // Admission Details
  admissionDate: {
    type: Date,
    required: [true, 'Admission date is required'],
    default: Date.now
  },
  admissionTime: {
    type: String,
    required: [true, 'Admission time is required']
  },
  
  // Hospital Details
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  ward: {
    type: String,
    required: [true, 'Ward is required'],
    trim: true
  },
  bedNumber: {
    type: String,
    required: [true, 'Bed number is required'],
    trim: true
  },
  
  // Medical Details
  assignedDoctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  doctorName: {
    type: String,
    trim: true
  },
  chiefComplaint: {
    type: String,
    trim: true
  },
  provisionalDiagnosis: {
    type: String,
    trim: true
  },
  admissionType: {
    type: String,
    enum: ['Emergency', 'Planned', 'OPD-Referred'],
    default: 'Planned'
  },
  
  // Status
  status: {
    type: String,
    enum: ['Active', 'Discharged', 'Transferred', 'Absconded'],
    default: 'Active',
    index: true
  },
  
  // Discharge Details
  dischargeDate: {
    type: Date
  },
  dischargeTime: {
    type: String
  },
  dischargedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  dischargeSummary: {
    type: String,
    trim: true
  },
  finalDiagnosis: {
    type: String,
    trim: true
  },
  followUpInstructions: {
    type: String,
    trim: true
  },
  
  // Financial
  estimatedCost: {
    type: Number,
    default: 0
  },
  advancePaid: {
    type: Number,
    default: 0
  },
  totalBilling: {
    type: Number,
    default: 0
  },
  medicineCharges: [{
    date: Date,
    medicines: [{
      medicineId: String,
      medicineName: String,
      quantity: Number,
      price: Number,
      totalPrice: Number
    }],
    totalAmount: Number,
    receiptNumber: String,
    issuedBy: String
  }],
  
  // Medicine Tracking Summary (auto-computed)
  medicineSummary: {
    totalIssued: { type: Number, default: 0 },
    totalReturned: { type: Number, default: 0 },
    netConsumed: { type: Number, default: 0 },
    totalCost: { type: Number, default: 0 },
    lastIssueDate: Date
  },
  
  // Flags
  isEmergency: {
    type: Boolean,
    default: false
  },
  requiresICU: {
    type: Boolean,
    default: false
  },
  
  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  }
}, {
  timestamps: true,
  versionKey: false
});

// Indexes
admissionSchema.index({ patientId: 1, status: 1 });
admissionSchema.index({ status: 1, admissionDate: -1 });
admissionSchema.index({ department: 1, status: 1 });

// Virtual for admission duration
admissionSchema.virtual('durationDays').get(function() {
  const endDate = this.dischargeDate || new Date();
  const diffTime = Math.abs(endDate - this.admissionDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Instance method to check if admission is active
admissionSchema.methods.isActive = function() {
  return this.status === 'Active';
};

// Static method to generate next admission ID
admissionSchema.statics.generateAdmissionId = async function() {
  const year = new Date().getFullYear();
  const prefix = `ADM-${year}-`;
  
  const lastAdmission = await this.findOne({
    admissionId: new RegExp(`^${prefix}`)
  }).sort({ admissionId: -1 });
  
  if (!lastAdmission) {
    return `${prefix}00001`;
  }
  
  const lastNumber = parseInt(lastAdmission.admissionId.split('-').pop());
  const newNumber = String(lastNumber + 1).padStart(5, '0');
  return `${prefix}${newNumber}`;
};

// Static method to get active admissions count
admissionSchema.statics.getActiveCount = function() {
  return this.countDocuments({ status: 'Active' });
};

// Static method to get today's admissions
admissionSchema.statics.getTodayAdmissions = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.countDocuments({
    admissionDate: { $gte: today },
    status: 'Active'
  });
};

// Static method to get today's discharges
admissionSchema.statics.getTodayDischarges = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.countDocuments({
    dischargeDate: { $gte: today },
    status: 'Discharged'
  });
};

const Admission = mongoose.model('Admission', admissionSchema);

module.exports = Admission;
