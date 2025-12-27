const mongoose = require('mongoose');

const prescriptionMedicineSchema = new mongoose.Schema({
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: [true, 'Medicine ID is required']
  },
  dosage: {
    type: String,
    required: [true, 'Dosage is required'],
    trim: true,
    // Examples: "1-0-1", "0-1-0", "1 tablet twice daily"
  },
  frequency: {
    type: String,
    required: [true, 'Frequency is required'],
    trim: true,
    // Examples: "After meals", "Before meals", "Every 8 hours"
  },
  qtyIssued: {
    type: Number,
    default: 0,
    min: [0, 'Quantity issued cannot be negative']
  },
  qtyPrescribed: {
    type: Number,
    required: [true, 'Quantity prescribed is required'],
    min: [1, 'Quantity prescribed must be at least 1']
  },
  status: {
    type: String,
    enum: {
      values: ['Prescribed', 'PartiallyIssued', 'Completed'],
      message: '{VALUE} is not a valid status'
    },
    default: 'Prescribed',
    required: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  }
}, { _id: true });

const prescriptionSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient ID is required']
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: [true, 'Doctor ID is required']
  },
  medicines: {
    type: [prescriptionMedicineSchema],
    required: [true, 'Medicines are required'],
    validate: {
      validator: function(medicines) {
        return medicines && medicines.length > 0;
      },
      message: 'At least one medicine must be prescribed'
    }
  },
  diagnosis: {
    type: String,
    trim: true,
    maxlength: [1000, 'Diagnosis cannot exceed 1000 characters']
  },
  specialInstructions: {
    type: String,
    trim: true,
    maxlength: [1000, 'Special instructions cannot exceed 1000 characters']
  },
  prescriptionDate: {
    type: Date,
    default: Date.now,
    required: true
  },
  validUntil: {
    type: Date,
    validate: {
      validator: function(value) {
        return !value || value > this.prescriptionDate;
      },
      message: 'Valid until date must be after prescription date'
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  versionKey: false
});

// Compound indexes for efficient queries
prescriptionSchema.index({ patientId: 1, createdAt: -1 });
prescriptionSchema.index({ doctorId: 1, createdAt: -1 });
prescriptionSchema.index({ prescriptionDate: -1 });
prescriptionSchema.index({ 'medicines.status': 1 });

// Virtual to check if all medicines are completed
prescriptionSchema.virtual('isFullyIssued').get(function() {
  return this.medicines.every(med => med.status === 'Completed');
});

// Virtual to get pending medicines count
prescriptionSchema.virtual('pendingMedicinesCount').get(function() {
  return this.medicines.filter(med => med.status !== 'Completed').length;
});

// Virtual to calculate completion percentage
prescriptionSchema.virtual('completionPercentage').get(function() {
  if (!this.medicines || this.medicines.length === 0) return 0;
  const completed = this.medicines.filter(med => med.status === 'Completed').length;
  return Math.round((completed / this.medicines.length) * 100);
});

// Pre-save hook to update medicine status based on quantity issued
prescriptionSchema.pre('save', function(next) {
  this.medicines.forEach(medicine => {
    if (medicine.qtyIssued === 0) {
      medicine.status = 'Prescribed';
    } else if (medicine.qtyIssued >= medicine.qtyPrescribed) {
      medicine.status = 'Completed';
      medicine.qtyIssued = medicine.qtyPrescribed; // Cap at prescribed quantity
    } else {
      medicine.status = 'PartiallyIssued';
    }
  });
  next();
});

// Instance method to issue medicine
prescriptionSchema.methods.issueMedicine = function(medicineSubDocId, quantity) {
  const medicine = this.medicines.id(medicineSubDocId);
  if (!medicine) {
    throw new Error('Medicine not found in prescription');
  }
  
  const remainingQty = medicine.qtyPrescribed - medicine.qtyIssued;
  if (quantity > remainingQty) {
    throw new Error(`Cannot issue more than remaining quantity: ${remainingQty}`);
  }
  
  medicine.qtyIssued += quantity;
  return this.save();
};

// Instance method to get pending medicines
prescriptionSchema.methods.getPendingMedicines = function() {
  return this.medicines.filter(med => med.status !== 'Completed');
};

// Static method to find active prescriptions by patient
prescriptionSchema.statics.findActiveByPatient = function(patientId) {
  return this.find({ patientId, isActive: true })
    .populate('patientId', 'UHID name bedNumber')
    .populate('doctorId', 'name role')
    .populate('medicines.medicineId', 'medicineName mg barcode')
    .sort({ createdAt: -1 });
};

// Static method to find prescriptions with pending medicines
prescriptionSchema.statics.findWithPendingMedicines = function() {
  return this.find({
    isActive: true,
    'medicines.status': { $in: ['Prescribed', 'PartiallyIssued'] }
  })
    .populate('patientId', 'UHID name bedNumber')
    .populate('medicines.medicineId', 'medicineName mg barcode currentStock');
};

const Prescription = mongoose.model('Prescription', prescriptionSchema);

module.exports = Prescription;
