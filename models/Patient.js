const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  // Unique Identifiers
  patientId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  UHID: {
    type: String,
    required: [true, 'UHID is required'],
    unique: true,
    trim: true,
    uppercase: true,
    index: true
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true
  },
  
  // Personal Details
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    minlength: [2, 'First name must be at least 2 characters'],
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    minlength: [2, 'Last name must be at least 2 characters'],
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: {
      values: ['Male', 'Female', 'Other'],
      message: '{VALUE} is not a valid gender'
    }
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  
  // Contact Information
  mobileNumber: {
    type: String,
    required: [true, 'Mobile number is required'],
    trim: true
  },
  alternateMobile: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  
  // Address
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' }
  },
  
  // Emergency Contact
  emergencyContact: {
    name: String,
    relation: String,
    mobile: String
  },
  
  // Medical History
  allergies: [String],
  chronicDiseases: [String],
  
  // Legacy fields (for backward compatibility)
  bedNumber: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: {
      values: ['Active', 'Inactive', 'Admitted', 'Discharged'],
      message: '{VALUE} is not a valid status'
    },
    default: 'Active'
  },
  assignedDoctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  
  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  versionKey: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for fast searching
patientSchema.index({ mobileNumber: 1 });
patientSchema.index({ status: 1, assignedDoctor: 1 });
patientSchema.index({ firstName: 'text', lastName: 'text' });

// Virtual for full name
patientSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age (calculated from dateOfBirth)
patientSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Virtual for patient age category
patientSchema.virtual('ageCategory').get(function() {
  if (this.age < 18) return 'Pediatric';
  if (this.age < 65) return 'Adult';
  return 'Senior';
});

// Virtual for full address
patientSchema.virtual('fullAddress').get(function() {
  if (!this.address) return '';
  const { street, city, state, pincode } = this.address;
  return [street, city, state, pincode].filter(Boolean).join(', ');
});

// Instance method to check if patient is admitted
patientSchema.methods.isAdmitted = function() {
  return this.status === 'Admitted';
};

// Static method to find patients by doctor
patientSchema.statics.findByDoctor = function(doctorId) {
  return this.find({ assignedDoctor: doctorId, status: 'Admitted' });
};

// Static method to generate next patient ID
patientSchema.statics.generatePatientId = async function() {
  const year = new Date().getFullYear();
  const prefix = `PAT-${year}-`;
  
  // Find the latest patient ID for this year
  const lastPatient = await this.findOne({
    patientId: new RegExp(`^${prefix}`)
  }).sort({ patientId: -1 });
  
  if (!lastPatient) {
    return `${prefix}00001`;
  }
  
  // Extract number and increment
  const lastNumber = parseInt(lastPatient.patientId.split('-').pop());
  const newNumber = String(lastNumber + 1).padStart(5, '0');
  return `${prefix}${newNumber}`;
};

const Patient = mongoose.model('Patient', patientSchema);

module.exports = Patient;
