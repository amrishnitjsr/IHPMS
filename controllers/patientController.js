const asyncHandler = require('../middleware/asyncHandler');
const Patient = require('../models/Patient');

/**
 * @desc    Create new patient
 * @route   POST /api/patients
 * @access  Private (Doctor, Nurse)
 */
exports.createPatient = asyncHandler(async (req, res) => {
  const { UHID, name, age, bedNumber, status, assignedDoctor } = req.body;

  // Check if patient with UHID already exists
  const existingPatient = await Patient.findOne({ UHID });

  if (existingPatient) {
    return res.status(400).json({
      success: false,
      error: 'Patient with this UHID already exists',
    });
  }

  const patient = await Patient.create({
    UHID,
    name,
    age,
    bedNumber,
    status: status || 'Admitted',
    assignedDoctor,
  });

  await patient.populate('assignedDoctor', 'name role');

  res.status(201).json({
    success: true,
    message: 'Patient created successfully',
    data: patient,
  });
});

/**
 * @desc    Get all patients
 * @route   GET /api/patients
 * @access  Private
 */
exports.getAllPatients = asyncHandler(async (req, res) => {
  const { status, doctorId, patientId, name } = req.query;

  let query = {};

  // Handle search by patient ID
  if (patientId) {
    const patient = await Patient.findOne({ patientId: patientId.toUpperCase() })
      .populate('assignedDoctor', 'name role');
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found'
      });
    }

    return res.status(200).json(patient);
  }

  // Handle search by name
  if (name) {
    const patients = await Patient.find({
      $or: [
        { firstName: new RegExp(name, 'i') },
        { lastName: new RegExp(name, 'i') }
      ]
    })
      .populate('assignedDoctor', 'name role')
      .sort({ createdAt: -1 })
      .limit(10);
    
    if (patients.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found'
      });
    }

    // Return first match for single search
    return res.status(200).json(patients[0]);
  }

  if (status) {
    query.status = status;
  }

  if (doctorId) {
    query.assignedDoctor = doctorId;
  }

  const patients = await Patient.find(query)
    .populate('assignedDoctor', 'name role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: patients.length,
    data: patients,
  });
});

/**
 * @desc    Get patient by UHID
 * @route   GET /api/patients/:UHID
 * @access  Private
 */
exports.getPatientByUHID = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ UHID: req.params.UHID }).populate(
    'assignedDoctor',
    'name role phone'
  );

  if (!patient) {
    return res.status(404).json({
      success: false,
      error: 'Patient not found',
    });
  }

  res.status(200).json({
    success: true,
    data: patient,
  });
});

/**
 * @desc    Update patient
 * @route   PUT /api/patients/:id
 * @access  Private (Doctor, Nurse)
 */
exports.updatePatient = asyncHandler(async (req, res) => {
  let patient = await Patient.findById(req.params.id);

  if (!patient) {
    return res.status(404).json({
      success: false,
      error: 'Patient not found',
    });
  }

  patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate('assignedDoctor', 'name role');

  res.status(200).json({
    success: true,
    message: 'Patient updated successfully',
    data: patient,
  });
});

/**
 * @desc    Discharge patient
 * @route   PUT /api/patients/:id/discharge
 * @access  Private (Doctor)
 */
exports.dischargePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);

  if (!patient) {
    return res.status(404).json({
      success: false,
      error: 'Patient not found',
    });
  }

  if (patient.status === 'Discharged') {
    return res.status(400).json({
      success: false,
      error: 'Patient already discharged',
    });
  }

  patient.status = 'Discharged';
  await patient.save();

  res.status(200).json({
    success: true,
    message: 'Patient discharged successfully',
    data: patient,
  });
});
