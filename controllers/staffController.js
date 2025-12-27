const Patient = require('../models/Patient');
const Staff = require('../models/Staff');
const Admission = require('../models/Admission');
const MedicineTransaction = require('../models/MedicineTransaction');
const DischargeReport = require('../models/DischargeReport');
const asyncHandler = require('../middleware/asyncHandler');

// @desc    Register new patient (MASTER RECORD - Created Once)
// @route   POST /api/staff/patients
// @access  Private (Staff only)
exports.registerPatient = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    dateOfBirth,
    gender,
    bloodGroup,
    mobileNumber,
    alternateMobile,
    email,
    address,
    emergencyContact,
    allergies,
    chronicDiseases,
    UHID
  } = req.body;

  // ============================================
  // DUPLICATE DETECTION (PRIMARY: Mobile Number)
  // ============================================
  let existingPatient = await Patient.findOne({ mobileNumber });
  
  // ============================================
  // DUPLICATE DETECTION (SECONDARY: Name + DOB)
  // ============================================
  if (!existingPatient && firstName && lastName && dateOfBirth) {
    existingPatient = await Patient.findOne({
      firstName: { $regex: new RegExp(`^${firstName}$`, 'i') },
      lastName: { $regex: new RegExp(`^${lastName}$`, 'i') },
      dateOfBirth: new Date(dateOfBirth)
    });
  }

  // ============================================
  // EXISTING PATIENT FOUND - Return Details
  // ============================================
  if (existingPatient) {
    // Get admission history
    const admissionCount = await Admission.countDocuments({
      patientId: existingPatient._id
    });

    const lastAdmission = await Admission.findOne({
      patientId: existingPatient._id
    })
      .sort({ admissionDate: -1 })
      .select('admissionId admissionDate dischargeDate status department');

    return res.status(200).json({
      success: true,
      isDuplicate: true,
      message: 'Patient already exists in system',
      action: 'REUSE_EXISTING',
      patient: {
        _id: existingPatient._id,
        patientId: existingPatient.patientId,
        UHID: existingPatient.UHID,
        barcode: existingPatient.barcode,
        firstName: existingPatient.firstName,
        lastName: existingPatient.lastName,
        fullName: existingPatient.fullName,
        dateOfBirth: existingPatient.dateOfBirth,
        age: existingPatient.age,
        gender: existingPatient.gender,
        bloodGroup: existingPatient.bloodGroup,
        mobileNumber: existingPatient.mobileNumber,
        alternateMobile: existingPatient.alternateMobile,
        email: existingPatient.email,
        address: existingPatient.address,
        emergencyContact: existingPatient.emergencyContact,
        allergies: existingPatient.allergies,
        chronicDiseases: existingPatient.chronicDiseases,
        status: existingPatient.status,
        admissionHistory: {
          totalAdmissions: admissionCount,
          lastAdmission: lastAdmission ? {
            admissionId: lastAdmission.admissionId,
            date: lastAdmission.admissionDate,
            status: lastAdmission.status,
            department: lastAdmission.department
          } : null
        }
      }
    });
  }

  // ============================================
  // NEW PATIENT - Create Master Record
  // ============================================
  const patientId = await Patient.generatePatientId();
  const barcode = patientId;

  const patient = await Patient.create({
    patientId,
    UHID: UHID || patientId,
    barcode,
    firstName,
    lastName,
    dateOfBirth,
    gender,
    bloodGroup,
    mobileNumber,
    alternateMobile,
    email,
    address,
    emergencyContact,
    allergies: allergies || [],
    chronicDiseases: chronicDiseases || [],
    status: 'Active',
    createdBy: req.user._id
  });

  res.status(201).json({
    success: true,
    isDuplicate: false,
    message: 'New patient registered successfully',
    action: 'CREATED',
    patient: {
      _id: patient._id,
      patientId: patient.patientId,
      UHID: patient.UHID,
      barcode: patient.barcode,
      firstName: patient.firstName,
      lastName: patient.lastName,
      fullName: patient.fullName,
      dateOfBirth: patient.dateOfBirth,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      mobileNumber: patient.mobileNumber,
      alternateMobile: patient.alternateMobile,
      email: patient.email,
      address: patient.address,
      emergencyContact: patient.emergencyContact,
      allergies: patient.allergies,
      chronicDiseases: patient.chronicDiseases,
      status: patient.status,
      admissionHistory: {
        totalAdmissions: 0,
        lastAdmission: null
      }
    }
  });
});

// @desc    Get all patients
// @route   GET /api/staff/patients
// @access  Private (Staff only)
// @note    By default, this endpoint excludes patients with status='Admitted'
//          to maintain separation between registered and admitted patient lists
exports.getAllPatients = asyncHandler(async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;

  let query = {};

  if (search) {
    query.$or = [
      { patientId: new RegExp(search, 'i') },
      { firstName: new RegExp(search, 'i') },
      { lastName: new RegExp(search, 'i') },
      { mobileNumber: new RegExp(search, 'i') },
      { UHID: new RegExp(search, 'i') }
    ];
  }

  // Handle status filtering
  if (status && status !== 'all') {
    query.status = status;
  } else if (!status) {
    // By default, exclude admitted patients from the registered patients list
    // This ensures patients appear in ONLY ONE list at a time:
    // - Registered Patients List: status != 'Admitted'
    // - Admitted Patients List: status = 'Admitted' + active admission
    query.status = { $ne: 'Admitted' };
  }
  // If status === 'all', don't filter by status (return all patients)

  const patients = await Patient.find(query)
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .select('-__v');

  const count = await Patient.countDocuments(query);

  res.json({
    success: true,
    patients,
    totalPages: Math.ceil(count / limit),
    currentPage: page,
    totalPatients: count
  });
});

// @desc    Get patient by ID
// @route   GET /api/staff/patients/:id
// @access  Private (Staff only)
exports.getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({
    $or: [
      { _id: req.params.id },
      { patientId: req.params.id },
      { UHID: req.params.id }
    ]
  }).select('-__v');

  if (!patient) {
    return res.status(404).json({
      success: false,
      message: 'Patient not found'
    });
  }

  // Get patient's admission history
  const admissions = await Admission.find({ patientId: patient._id })
    .sort({ admissionDate: -1 })
    .populate('assignedDoctor', 'name')
    .select('-__v');

  res.json({
    success: true,
    patient,
    admissions
  });
});

// @desc    Create new admission
// @route   POST /api/staff/admissions
// @access  Private (Staff only)
exports.createAdmission = asyncHandler(async (req, res) => {
  const {
    patientId,
    department,
    ward,
    bedNumber,
    assignedDoctor,
    doctorName,
    chiefComplaint,
    provisionalDiagnosis,
    admissionType
  } = req.body;

  // Check if patient exists
  const patient = await Patient.findById(patientId);
  if (!patient) {
    return res.status(404).json({
      success: false,
      message: 'Patient not found'
    });
  }

  // Check if patient has active admission
  const activeAdmission = await Admission.findOne({
    patientId: patient._id,
    status: 'Active'
  });

  if (activeAdmission) {
    return res.status(400).json({
      success: false,
      message: 'Patient already has an active admission',
      existingAdmission: {
        admissionId: activeAdmission.admissionId,
        department: activeAdmission.department,
        admissionDate: activeAdmission.admissionDate
      }
    });
  }

  // Generate admission ID
  const admissionId = await Admission.generateAdmissionId();

  // Get current date and time
  const now = new Date();
  const admissionTime = now.toTimeString().split(' ')[0];

  // Create admission
  const admission = await Admission.create({
    admissionId,
    patientId: patient._id,
    admissionDate: now,
    admissionTime,
    department,
    ward,
    bedNumber,
    assignedDoctor: assignedDoctor || null,
    doctorName: doctorName || null,
    chiefComplaint,
    provisionalDiagnosis,
    admissionType: admissionType || 'Emergency',
    status: 'Active',
    createdBy: req.user._id
  });

  // Update patient status to 'Admitted'
  // This removes the patient from the registered patients list
  // and makes them appear in the admitted patients list
  patient.status = 'Admitted';
  patient.currentAdmissionId = admission._id;
  await patient.save();

  // Populate doctor details if assignedDoctor is provided
  if (admission.assignedDoctor) {
    await admission.populate('assignedDoctor', 'name');
  }

  res.status(201).json({
    success: true,
    message: 'Admission created successfully',
    admission
  });
});

// @desc    Get all doctors (staff with doctor role)
// @route   GET /api/staff/doctors
// @access  Private (Staff only)
exports.getDoctors = asyncHandler(async (req, res) => {
  const doctors = await Staff.find({ 
    isActive: true 
  }).select('name firstName lastName email username');

  // Format doctors with proper name display
  const formattedDoctors = doctors.map(doc => ({
    _id: doc._id,
    name: doc.name || `${doc.firstName || ''} ${doc.lastName || ''}`.trim() || doc.username,
    email: doc.email || ''
  }));

  res.status(200).json({
    success: true,
    count: formattedDoctors.length,
    doctors: formattedDoctors
  });
});

// @desc    Get all admissions
// @route   GET /api/staff/admissions
// @access  Private (Staff only)
exports.getAllAdmissions = asyncHandler(async (req, res) => {
  const { status, department, search, page = 1, limit = 20 } = req.query;

  let query = {};

  if (status) {
    query.status = status;
  }

  if (department) {
    query.department = department;
  }

  let admissions = await Admission.find(query)
    .sort({ admissionDate: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .populate({
      path: 'patientId',
      select: 'patientId firstName middleName lastName dateOfBirth gender mobileNumber'
    })
    .populate({
      path: 'assignedDoctor',
      select: 'name',
      options: { strictPopulate: false }
    })
    .select('-__v')
    .lean(); // Use lean for better performance

  // Transform data to include computed fullName and age
  admissions = admissions.map(admission => {
    if (admission.patientId) {
      const patient = admission.patientId;
      
      // Compute fullName
      const fullName = `${patient.firstName || ''} ${patient.middleName || ''} ${patient.lastName || ''}`.replace(/\s+/g, ' ').trim();
      
      // Compute age
      let age = null;
      if (patient.dateOfBirth) {
        const today = new Date();
        const birthDate = new Date(patient.dateOfBirth);
        age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
      }
      
      admission.patientId = {
        ...patient,
        fullName,
        age
      };
    }
    return admission;
  });

  // Search filter (if provided)
  if (search) {
    admissions = admissions.filter(admission => {
      const searchLower = search.toLowerCase();
      return (
        admission.admissionId.toLowerCase().includes(searchLower) ||
        (admission.patientId && admission.patientId.patientId.toLowerCase().includes(searchLower)) ||
        (admission.patientId && admission.patientId.fullName && admission.patientId.fullName.toLowerCase().includes(searchLower))
      );
    });
  }

  const count = await Admission.countDocuments(query);

  res.json({
    success: true,
    admissions,
    totalPages: Math.ceil(count / limit),
    currentPage: page,
    totalAdmissions: count
  });
});

// @desc    Get admission by ID
// @route   GET /api/staff/admissions/:id
// @access  Private (Staff only)
exports.getAdmissionById = asyncHandler(async (req, res) => {
  const admission = await Admission.findOne({
    $or: [
      { _id: req.params.id },
      { admissionId: req.params.id }
    ]
  })
    .populate('patientId', '-__v')
    .populate({
      path: 'assignedDoctor',
      select: 'name email',
      options: { strictPopulate: false }
    })
    .populate('admittedBy', 'name')
    .select('-__v');

  if (!admission) {
    return res.status(404).json({
      success: false,
      message: 'Admission not found'
    });
  }

  // Get medicine transactions for this admission
  const medicineTransactions = await MedicineTransaction.find({
    admissionId: admission._id
  })
    .populate('issuedBy', 'name')
    .sort({ issuedDate: -1 });

  res.json({
    success: true,
    admission,
    medicineTransactions
  });
});

// @desc    Get dashboard statistics
// @route   GET /api/staff/dashboard/stats
// @access  Private (Staff only)
exports.getDashboardStats = asyncHandler(async (req, res) => {
  // Active admissions
  const activeAdmissions = await Admission.getActiveCount();

  // Today's admissions
  const todayAdmissions = await Admission.getTodayAdmissions();

  // Today's discharges
  const todayDischarges = await Admission.getTodayDischarges();

  // Pending discharges (admissions > 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const pendingDischarges = await Admission.countDocuments({
    status: 'Active',
    admissionDate: { $lte: sevenDaysAgo }
  });

  // Total registered patients (excluding admitted patients)
  const totalPatients = await Patient.countDocuments({ status: { $ne: 'Admitted' } });

  res.json({
    success: true,
    stats: {
      activeAdmissions,
      todayAdmissions,
      todayDischarges,
      pendingDischarges,
      totalPatients
    }
  });
});

// @desc    Get recent admissions for dashboard
// @route   GET /api/staff/dashboard/recent-admissions
// @access  Private (Staff only)
exports.getRecentAdmissions = asyncHandler(async (req, res) => {
  const recentAdmissions = await Admission.find({ status: 'Active' })
    .sort({ admissionDate: -1 })
    .populate({
      path: 'patientId',
      select: 'patientId firstName middleName lastName dateOfBirth gender mobileNumber'
    })
    .populate({
      path: 'assignedDoctor',
      select: 'name',
      options: { strictPopulate: false }
    })
    .select('admissionId department ward bedNumber admissionDate doctorName status')
    .lean(); // Use lean for better performance

  console.log('📊 Recent Admissions Query Result:', {
    count: recentAdmissions.length,
    admissions: recentAdmissions.map(a => ({
      id: a.admissionId,
      status: a.status,
      patientId: a.patientId?._id,
      ward: a.ward,
      bed: a.bedNumber
    }))
  });

  // Transform data to include computed fullName and age
  const formattedAdmissions = recentAdmissions.map(admission => {
    if (admission.patientId) {
      const patient = admission.patientId;
      
      // Compute fullName
      const fullName = `${patient.firstName || ''} ${patient.middleName || ''} ${patient.lastName || ''}`.replace(/\s+/g, ' ').trim();
      
      // Compute age
      let age = null;
      if (patient.dateOfBirth) {
        const today = new Date();
        const birthDate = new Date(patient.dateOfBirth);
        age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
      }
      
      admission.patientId = {
        ...patient,
        fullName,
        age
      };
    }
    return admission;
  });

  console.log('📤 Sending Response:', {
    count: formattedAdmissions.length,
    sample: formattedAdmissions[0]
  });

  res.json({
    success: true,
    recentAdmissions: formattedAdmissions
  });
});

module.exports = exports;
