const mongoose = require('mongoose');

const medicineIssueSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  admissionId: {
    type: String,
    required: false // Not required for post-discharge or walk-in
  },
  prescriptionId: {
    type: String,
    required: false // Not required for manual entry
  },
  issueType: {
    type: String,
    enum: ['admitted', 'post-discharge', 'pharmacy-only', 'walk-in'],
    default: 'admitted'
  },
  medicines: [{
    medicineId: String, // Can be null for manual entry
    medicineName: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    dosage: String,
    frequency: String
  }],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  // Payment Details
  discount: {
    type: Number,
    default: 0,
    min: 0
  },
  finalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMode: {
    type: String,
    enum: ['cash', 'card', 'upi', 'unpaid'],
    default: 'cash'
  },
  amountPaid: {
    type: Number,
    default: 0,
    min: 0
  },
  dueAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  paymentStatus: {
    type: String,
    enum: ['paid', 'partial', 'unpaid'],
    default: 'paid'
  },
  // Identifiers
  billNumber: {
    type: String,
    required: true
  },
  receiptNumber: {
    type: String,
    required: true
  },
  issuedBy: {
    type: String,
    required: true
  },
  issueDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for faster queries
medicineIssueSchema.index({ admissionId: 1, issueDate: -1 });
medicineIssueSchema.index({ patientId: 1 });
medicineIssueSchema.index({ receiptNumber: 1 }, { unique: true }); // Moved unique here
medicineIssueSchema.index({ billNumber: 1 }, { unique: true }); // Moved unique here
medicineIssueSchema.index({ paymentStatus: 1 });
medicineIssueSchema.index({ issueDate: -1 });
// Compound indexes for common query patterns
medicineIssueSchema.index({ paymentStatus: 1, issueDate: -1 });
medicineIssueSchema.index({ issueType: 1, issueDate: -1 });
medicineIssueSchema.index({ paymentStatus: 1, issueType: 1, issueDate: -1 });

module.exports = mongoose.model('MedicineIssue', medicineIssueSchema);
