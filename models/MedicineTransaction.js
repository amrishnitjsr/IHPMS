const mongoose = require('mongoose');

const medicineTransactionSchema = new mongoose.Schema({
  // Unique Identifier
  transactionId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  
  // Patient & Admission Link
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient ID is required'],
    index: true
  },
  admissionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admission',
    required: [true, 'Admission ID is required'],
    index: true
  },
  
  // Medicine Details
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory'
  },
  medicineName: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true
  },
  batchNumber: {
    type: String,
    required: [true, 'Batch number is required'],
    trim: true
  },
  expiryDate: {
    type: Date
  },
  
  // Transaction Details
  transactionType: {
    type: String,
    enum: ['Issue', 'Return', 'Adjustment'],
    required: [true, 'Transaction type is required'],
    index: true
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity cannot be negative']
  },
  unitPrice: {
    type: Number,
    required: [true, 'Unit price is required'],
    min: [0, 'Price cannot be negative']
  },
  totalPrice: {
    type: Number,
    required: true
  },
  
  // Issue Details
  issuedDate: {
    type: Date,
    default: Date.now,
    index: true
  },
  issuedTime: {
    type: String
  },
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: [true, 'Issued by is required']
  },
  prescriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Prescription'
  },
  
  // Return Details
  returnDate: {
    type: Date
  },
  returnTime: {
    type: String
  },
  returnQuantity: {
    type: Number,
    default: 0
  },
  returnReason: {
    type: String,
    trim: true
  },
  returnedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  refundAmount: {
    type: Number,
    default: 0
  },
  
  // Status
  status: {
    type: String,
    enum: ['Issued', 'Partially-Returned', 'Fully-Returned', 'Expired', 'Cancelled'],
    default: 'Issued',
    index: true
  },
  
  // Safety Flags
  isDuplicateWarning: {
    type: Boolean,
    default: false
  },
  isExcessiveQuantity: {
    type: Boolean,
    default: false
  },
  
  // Notes
  notes: {
    type: String,
    trim: true
  },
  
  // Metadata
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  versionKey: false
});

// Indexes
medicineTransactionSchema.index({ patientId: 1, admissionId: 1 });
medicineTransactionSchema.index({ admissionId: 1, status: 1 });
medicineTransactionSchema.index({ issuedDate: -1 });
medicineTransactionSchema.index({ transactionType: 1, status: 1 });

// Pre-save middleware to calculate total price
medicineTransactionSchema.pre('save', function(next) {
  if (this.isModified('quantity') || this.isModified('unitPrice')) {
    this.totalPrice = this.quantity * this.unitPrice;
  }
  next();
});

// Static method to generate transaction ID
medicineTransactionSchema.statics.generateTransactionId = async function() {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const prefix = `MED-${year}${month}-`;
  
  const lastTransaction = await this.findOne({
    transactionId: new RegExp(`^${prefix}`)
  }).sort({ transactionId: -1 });
  
  if (!lastTransaction) {
    return `${prefix}00001`;
  }
  
  const lastNumber = parseInt(lastTransaction.transactionId.split('-').pop());
  const newNumber = String(lastNumber + 1).padStart(5, '0');
  return `${prefix}${newNumber}`;
};

// Static method to get medicine summary for admission
medicineTransactionSchema.statics.getSummaryByAdmission = async function(admissionId) {
  const transactions = await this.find({
    admissionId,
    status: { $ne: 'Cancelled' }
  });
  
  const summary = {
    totalIssued: 0,
    totalReturned: 0,
    netConsumed: 0,
    totalCost: 0,
    transactions: transactions.length
  };
  
  transactions.forEach(txn => {
    if (txn.transactionType === 'Issue') {
      summary.totalIssued += txn.quantity;
      summary.totalCost += txn.totalPrice;
    } else if (txn.transactionType === 'Return') {
      summary.totalReturned += txn.returnQuantity;
      summary.totalCost -= txn.refundAmount;
    }
  });
  
  summary.netConsumed = summary.totalIssued - summary.totalReturned;
  
  return summary;
};

// Static method to check for duplicate medicine issue (within 24 hours)
medicineTransactionSchema.statics.checkDuplicateIssue = async function(admissionId, medicineName) {
  const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  const recentIssue = await this.findOne({
    admissionId,
    medicineName: new RegExp(medicineName, 'i'),
    transactionType: 'Issue',
    issuedDate: { $gte: last24Hours },
    status: 'Issued'
  });
  
  return !!recentIssue;
};

const MedicineTransaction = mongoose.model('MedicineTransaction', medicineTransactionSchema);

module.exports = MedicineTransaction;
