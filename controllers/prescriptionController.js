const asyncHandler = require('../middleware/asyncHandler');
const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');
const Staff = require('../models/Staff');
const Inventory = require('../models/Inventory');

/**
 * @desc    Create new prescription
 * @route   POST /api/prescriptions
 * @access  Private (Doctor only)
 */
exports.createPrescription = asyncHandler(async (req, res) => {
  const {
    patientId,
    medicines,
    diagnosis,
    specialInstructions,
    validUntil,
  } = req.body;

  // Verify patient exists and is admitted
  const patient = await Patient.findById(patientId);

  if (!patient) {
    return res.status(404).json({
      success: false,
      error: 'Patient not found',
    });
  }

  if (patient.status !== 'Admitted') {
    return res.status(400).json({
      success: false,
      error: 'Cannot prescribe medicine to discharged patient',
    });
  }

  // Verify all medicines exist in inventory
  for (const med of medicines) {
    const medicine = await Inventory.findById(med.medicineId);
    if (!medicine) {
      return res.status(404).json({
        success: false,
        error: `Medicine with ID ${med.medicineId} not found in inventory`,
      });
    }
  }

  // Create prescription
  const prescription = await Prescription.create({
    patientId,
    doctorId: req.user._id, // From JWT token
    medicines,
    diagnosis,
    specialInstructions,
    prescriptionDate: new Date(),
    validUntil,
    isActive: true,
  });

  await prescription.populate([
    { path: 'patientId', select: 'UHID name bedNumber' },
    { path: 'doctorId', select: 'name role' },
    { path: 'medicines.medicineId', select: 'medicineName mg barcode currentStock' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Prescription created successfully',
    data: prescription,
  });
});

/**
 * @desc    Get prescriptions by patient UHID
 * @route   GET /api/prescriptions/patient/:UHID
 * @access  Private
 */
exports.getPrescriptionsByPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ UHID: req.params.UHID });

  if (!patient) {
    return res.status(404).json({
      success: false,
      error: 'Patient not found',
    });
  }

  const prescriptions = await Prescription.findActiveByPatient(patient._id);

  res.status(200).json({
    success: true,
    count: prescriptions.length,
    data: prescriptions,
  });
});

/**
 * @desc    Get prescription by ID
 * @route   GET /api/prescriptions/:id
 * @access  Private
 */
exports.getPrescriptionById = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id)
    .populate('patientId', 'UHID name bedNumber')
    .populate('doctorId', 'name role')
    .populate('medicines.medicineId', 'medicineName mg barcode currentStock');

  if (!prescription) {
    return res.status(404).json({
      success: false,
      error: 'Prescription not found',
    });
  }

  res.status(200).json({
    success: true,
    data: prescription,
  });
});

/**
 * @desc    Get prescriptions with pending medicines
 * @route   GET /api/prescriptions/pending
 * @access  Private (Nurse, StoreKeeper)
 */
exports.getPendingPrescriptions = asyncHandler(async (req, res) => {
  const prescriptions = await Prescription.findWithPendingMedicines();

  res.status(200).json({
    success: true,
    count: prescriptions.length,
    data: prescriptions,
  });
});

/**
 * @desc    Deactivate prescription
 * @route   PUT /api/prescriptions/:id/deactivate
 * @access  Private (Doctor only)
 */
exports.deactivatePrescription = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id);

  if (!prescription) {
    return res.status(404).json({
      success: false,
      error: 'Prescription not found',
    });
  }

  // Only the prescribing doctor can deactivate
  if (prescription.doctorId.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      error: 'You are not authorized to deactivate this prescription',
    });
  }

  prescription.isActive = false;
  await prescription.save();

  res.status(200).json({
    success: true,
    message: 'Prescription deactivated successfully',
    data: prescription,
  });
});
