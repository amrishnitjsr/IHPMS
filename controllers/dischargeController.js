const Admission = require('../models/Admission');
const Patient = require('../models/Patient');
const MedicineTransaction = require('../models/MedicineTransaction');
const DischargeReport = require('../models/DischargeReport');
const asyncHandler = require('../middleware/asyncHandler');

// @desc    Initiate discharge process
// @route   POST /api/discharge/initiate
// @access  Private (Staff only)
exports.initiateDischarge = asyncHandler(async (req, res) => {
  const {
    admissionId,
    finalDiagnosis,
    clinicalFindings,
    investigationResults,
    treatmentGiven,
    proceduresDone,
    dischargeAdvice,
    followUpInstructions,
    followUpDate,
    dietInstructions,
    activityRestrictions,
    medicationsOnDischarge,
    conditionOnDischarge,
    dischargeType,
    billing,
    payment
  } = req.body;

  console.log('📋 Discharge Request:', {
    admissionId,
    requestedBy: req.user?.name,
    finalDiagnosis: finalDiagnosis?.substring(0, 50)
  });

  // Find admission
  const admission = await Admission.findById(admissionId)
    .populate('patientId')
    .populate('assignedDoctor', 'name');

  if (!admission) {
    console.error('❌ Admission not found:', admissionId);
    return res.status(404).json({
      success: false,
      message: 'Admission not found'
    });
  }

  console.log('🔍 Admission Found:', {
    _id: admission._id,
    admissionId: admission.admissionId,
    currentStatus: admission.status,
    statusType: typeof admission.status,
    patientName: admission.patientId?.firstName + ' ' + admission.patientId?.lastName,
    ward: admission.ward,
    bed: admission.bedNumber
  });

  if (admission.status !== 'Active') {
    console.error('❌ Admission not active:', {
      admissionId: admission.admissionId,
      currentStatus: admission.status,
      expectedStatus: 'Active'
    });
    return res.status(400).json({
      success: false,
      message: `This admission is not active. Current status: ${admission.status}`
    });
  }

  console.log('✅ Admission is active, proceeding with discharge...');

  // Get medicine summary
  const medicineSummary = await MedicineTransaction.getSummaryByAdmission(admissionId);

  // Update admission with discharge details
  const now = new Date();
  admission.dischargeDate = now;
  admission.dischargeTime = now.toTimeString().split(' ')[0];
  admission.finalDiagnosis = finalDiagnosis;
  admission.dischargeSummary = dischargeAdvice;
  admission.dischargedBy = req.user._id;
  admission.status = 'Discharged';
  
  // Update medicine summary
  admission.medicineSummary = {
    totalIssued: medicineSummary.totalIssued,
    totalReturned: medicineSummary.totalReturned,
    netConsumed: medicineSummary.netConsumed,
    totalCost: medicineSummary.totalCost
  };

  await admission.save();

  // Update patient status
  const patient = await Patient.findById(admission.patientId);
  patient.status = 'Discharged';
  patient.currentAdmissionId = null;
  await patient.save();

  // Generate report ID
  const reportId = await DischargeReport.generateReportId();

  // Get detailed medicine list
  const medicineTransactions = await MedicineTransaction.find({
    admissionId,
    status: { $ne: 'Cancelled' }
  }).sort({ issuedDate: 1 });

  const medicinesIssued = medicineTransactions
    .filter(txn => txn.transactionType === 'Issue')
    .map(txn => ({
      medicineName: txn.medicineName,
      quantity: txn.quantity,
      unitPrice: txn.unitPrice,
      totalPrice: txn.totalPrice,
      issuedDate: txn.issuedDate,
      returnQuantity: txn.returnQuantity,
      netQuantity: txn.quantity - txn.returnQuantity
    }));

  // Create discharge report
  const dischargeReport = await DischargeReport.create({
    reportId,
    patientId: admission.patientId._id,
    admissionId: admission._id,
    patientName: admission.patientId.fullName,
    patientAge: admission.patientId.age,
    patientGender: admission.patientId.gender,
    patientUHID: admission.patientId.UHID,
    admissionDate: admission.admissionDate,
    dischargeDate: admission.dischargeDate,
    department: admission.department,
    ward: admission.ward,
    bedNumber: admission.bedNumber,
    chiefComplaint: admission.chiefComplaint,
    provisionalDiagnosis: admission.provisionalDiagnosis,
    finalDiagnosis,
    clinicalFindings,
    investigationResults,
    treatmentGiven,
    proceduresDone: proceduresDone || [],
    assignedDoctor: admission.assignedDoctor?._id || null,
    doctorName: admission.assignedDoctor?.name || admission.doctorName || 'Not Assigned',
    medicinesSummary: admission.medicineSummary,
    medicinesIssued,
    dischargeAdvice,
    followUpInstructions,
    followUpDate,
    dietInstructions,
    activityRestrictions,
    medicationsOnDischarge: medicationsOnDischarge || [],
    conditionOnDischarge,
    dischargeType: dischargeType || 'Normal',
    billing: billing || {},
    payment: payment || {},
    generatedBy: req.user._id,
    status: 'Finalized'
  });

  res.status(200).json({
    success: true,
    message: 'Patient discharged successfully',
    dischargeReport: {
      _id: dischargeReport._id,
      reportId: dischargeReport.reportId,
      admission: admission._id,
      patientId: dischargeReport.patientId,
      patientName: dischargeReport.patientName,
      patientUHID: dischargeReport.patientUHID,
      admissionDate: dischargeReport.admissionDate,
      dischargeDate: dischargeReport.dischargeDate,
      totalDays: dischargeReport.totalDays,
      department: dischargeReport.department,
      finalDiagnosis: dischargeReport.finalDiagnosis,
      doctorName: dischargeReport.doctorName,
      billing: dischargeReport.billing,
      payment: dischargeReport.payment,
      medicinesSummary: dischargeReport.medicinesSummary,
      status: dischargeReport.status
    }
  });
});

// @desc    Get discharge report by ID
// @route   GET /api/discharge/report/:id
// @access  Private
exports.getDischargeReport = asyncHandler(async (req, res) => {
  const report = await DischargeReport.findOne({
    $or: [
      { _id: req.params.id },
      { reportId: req.params.id },
      { admissionId: req.params.id }
    ]
  })
    .populate('patientId', '-__v')
    .populate('assignedDoctor', 'name email')
    .populate('generatedBy', 'name')
    .select('-__v');

  if (!report) {
    return res.status(404).json({
      success: false,
      message: 'Discharge report not found'
    });
  }

  res.json({
    success: true,
    report
  });
});

// @desc    Get all discharge reports
// @route   GET /api/discharge/reports
// @access  Private (Staff/Admin only)
exports.getAllDischargeReports = asyncHandler(async (req, res) => {
  console.log('📋 GET /api/discharge/reports - Request received');
  console.log('👤 User:', req.user?.name, '- Role:', req.user?.role);
  
  const { startDate, endDate, status, page = 1, limit = 20 } = req.query;
  console.log('🔍 Query params:', { startDate, endDate, status, page, limit });

  let query = {};

  if (status) {
    query.status = status;
  }

  if (startDate && endDate) {
    query.dischargeDate = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  console.log('🔎 MongoDB query:', query);

  const reports = await DischargeReport.find(query)
    .sort({ dischargeDate: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .populate('patientId', 'patientId fullName')
    .populate('assignedDoctor', 'name')
    .select('-medicinesIssued -proceduresDone');

  const count = await DischargeReport.countDocuments(query);

  console.log('✅ Found', reports.length, 'discharge reports (Total:', count, ')');
  if (reports.length > 0) {
    console.log('📄 First report:', {
      id: reports[0]._id,
      reportId: reports[0].reportId,
      patientId: reports[0].patientId?.patientId,
      patientName: reports[0].patientId?.fullName
    });
  }

  res.json({
    success: true,
    reports,
    totalPages: Math.ceil(count / limit),
    currentPage: page,
    totalReports: count
  });
});

// @desc    Generate PDF discharge report
// @route   GET /api/discharge/report/:id/pdf
// @access  Private
exports.generatePDFReport = asyncHandler(async (req, res) => {
  const report = await DischargeReport.findOne({
    $or: [
      { _id: req.params.id },
      { reportId: req.params.id }
    ]
  })
    .populate('patientId')
    .populate('assignedDoctor', 'name email');

  if (!report) {
    return res.status(404).json({
      success: false,
      message: 'Discharge report not found'
    });
  }

  // TODO: Implement PDF generation using jsPDF or PDFKit
  // For now, return the report data
  res.json({
    success: true,
    message: 'PDF generation endpoint - implementation pending',
    report
  });
});

module.exports = exports;
