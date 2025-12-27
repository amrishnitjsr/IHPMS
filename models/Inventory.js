const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  barcode: {
    type: String,
    required: [true, 'Barcode is required'],
    unique: true,
    trim: true,
    uppercase: true,
    index: true // Index for fast searching
  },
  medicineName: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true,
    minlength: [2, 'Medicine name must be at least 2 characters long'],
    maxlength: [200, 'Medicine name cannot exceed 200 characters']
  },
  mg: {
    type: Number,
    required: [true, 'Dosage in mg is required'],
    min: [0, 'Dosage cannot be negative']
  },
  manufacturer: {
    type: String,
    required: [true, 'Manufacturer name is required'],
    trim: true
  },
  batchNumber: {
    type: String,
    required: [true, 'Batch number is required'],
    trim: true,
    uppercase: true
  },
  expiryDate: {
    type: Date,
    required: [true, 'Expiry date is required'],
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'Expiry date must be in the future'
    }
  },
  currentStock: {
    type: Number,
    required: [true, 'Current stock is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  pricePerUnit: {
    type: Number,
    required: [true, 'Price per unit is required'],
    min: [0, 'Price cannot be negative']
  },
  lowStockThreshold: {
    type: Number,
    default: 10,
    min: [0, 'Threshold cannot be negative']
  }
}, {
  timestamps: true,
  versionKey: false
});

// Compound indexes for efficient queries
inventorySchema.index({ medicineName: 1, mg: 1 });
inventorySchema.index({ expiryDate: 1 });
inventorySchema.index({ currentStock: 1 });

// Virtual to check if stock is low
inventorySchema.virtual('isLowStock').get(function() {
  return this.currentStock <= this.lowStockThreshold;
});

// Virtual to check if medicine is expired
inventorySchema.virtual('isExpired').get(function() {
  return this.expiryDate < new Date();
});

// Virtual to check if medicine is near expiry (within 30 days)
inventorySchema.virtual('isNearExpiry').get(function() {
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  return this.expiryDate <= thirtyDaysFromNow && this.expiryDate > new Date();
});

// Instance method to add stock
inventorySchema.methods.addStock = function(quantity) {
  this.currentStock += quantity;
  return this.save();
};

// Instance method to reduce stock
inventorySchema.methods.reduceStock = function(quantity) {
  if (this.currentStock < quantity) {
    throw new Error('Insufficient stock available');
  }
  this.currentStock -= quantity;
  return this.save();
};

// Static method to find low stock medicines
inventorySchema.statics.findLowStock = function() {
  return this.find({
    $expr: { $lte: ['$currentStock', '$lowStockThreshold'] }
  });
};

// Static method to find expired medicines
inventorySchema.statics.findExpired = function() {
  return this.find({ expiryDate: { $lt: new Date() } });
};

// Static method to find medicines expiring soon (within specified days)
inventorySchema.statics.findExpiringSoon = function(days = 30) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  return this.find({
    expiryDate: { $gte: new Date(), $lte: futureDate }
  });
};

const Inventory = mongoose.model('Inventory', inventorySchema);

module.exports = Inventory;
