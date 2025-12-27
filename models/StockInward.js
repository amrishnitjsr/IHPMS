const mongoose = require('mongoose');

const stockInwardItemSchema = new mongoose.Schema({
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: [true, 'Medicine ID is required']
  },
  qtyReceived: {
    type: Number,
    required: [true, 'Quantity received is required'],
    min: [1, 'Quantity must be at least 1']
  },
  unitPrice: {
    type: Number,
    required: [true, 'Unit price is required'],
    min: [0, 'Unit price cannot be negative']
  }
}, { _id: false });

const stockInwardSchema = new mongoose.Schema({
  mrName: {
    type: String,
    required: [true, 'MR (Medical Representative) name is required'],
    trim: true,
    minlength: [2, 'MR name must be at least 2 characters long'],
    maxlength: [100, 'MR name cannot exceed 100 characters']
  },
  invoiceNumber: {
    type: String,
    required: [true, 'Invoice number is required'],
    trim: true,
    unique: true,
    uppercase: true
  },
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: [true, 'Staff ID is required']
  },
  items: {
    type: [stockInwardItemSchema],
    required: [true, 'Items are required'],
    validate: {
      validator: function(items) {
        return items && items.length > 0;
      },
      message: 'At least one item must be included'
    }
  },
  totalAmount: {
    type: Number,
    required: [true, 'Total amount is required'],
    min: [0, 'Total amount cannot be negative']
  },
  invoicePhotoUrl: {
    type: String,
    trim: true,
    match: [/^https?:\/\/.+/, 'Please provide a valid URL']
  },
  status: {
    type: String,
    enum: {
      values: ['PendingApproval', 'Approved'],
      message: '{VALUE} is not a valid status'
    },
    default: 'PendingApproval',
    required: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  approvedAt: {
    type: Date
  }
}, {
  timestamps: true,
  versionKey: false
});

// Indexes for efficient queries
stockInwardSchema.index({ status: 1, createdAt: -1 });
stockInwardSchema.index({ staffId: 1 });

// Virtual to calculate total items count
stockInwardSchema.virtual('totalItems').get(function() {
  return this.items.reduce((sum, item) => sum + item.qtyReceived, 0);
});

// Pre-save hook to calculate total amount if not provided
stockInwardSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('items')) {
    this.totalAmount = this.items.reduce((sum, item) => {
      return sum + (item.qtyReceived * item.unitPrice);
    }, 0);
  }
  next();
});

// Instance method to approve stock inward
stockInwardSchema.methods.approve = function(approvedByStaffId) {
  this.status = 'Approved';
  this.approvedBy = approvedByStaffId;
  this.approvedAt = new Date();
  return this.save();
};

// Instance method to check if approved
stockInwardSchema.methods.isApproved = function() {
  return this.status === 'Approved';
};

// Static method to find pending approvals
stockInwardSchema.statics.findPendingApprovals = function() {
  return this.find({ status: 'PendingApproval' })
    .populate('staffId', 'name role')
    .sort({ createdAt: -1 });
};

// Static method to find approved stock inwards within date range
stockInwardSchema.statics.findApprovedInDateRange = function(startDate, endDate) {
  return this.find({
    status: 'Approved',
    approvedAt: { $gte: startDate, $lte: endDate }
  }).populate('staffId approvedBy', 'name role');
};

const StockInward = mongoose.model('StockInward', stockInwardSchema);

module.exports = StockInward;
