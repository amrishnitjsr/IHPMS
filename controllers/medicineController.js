const asyncHandler = require('../middleware/asyncHandler');
const Patient = require('../models/Patient');
const Prescription = require('../models/Prescription');
const Inventory = require('../models/Inventory');
const Transaction = require('../models/Transaction');
const Staff = require('../models/Staff');
const { generate4DigitOTP, getOTPExpiry } = require('../utils/otp');

/**
 * @desc    Issue medicine to patient (only if prescribed by doctor)
 * @route   POST /api/issue-medicine
 * @access  Private (Nurse, StoreKeeper)
 */
exports.issueMedicine = asyncHandler(async (req, res) => {
  const {
    UHID,
    medicineBarcode,
    quantity,
    wardBoyId,
    nurseId,
    prescriptionId,
  } = req.body;

  // Validate required fields
  if (!UHID || !medicineBarcode || !quantity || !wardBoyId || !nurseId) {
    return res.status(400).json({
      success: false,
      error: 'Please provide UHID, medicine barcode, quantity, ward boy ID, and nurse ID',
    });
  }

  // 1. Find patient by UHID
  const patient = await Patient.findOne({ UHID }).populate(
    'assignedDoctor',
    'name role'
  );

  if (!patient) {
    return res.status(404).json({
      success: false,
      error: `Patient with UHID ${UHID} not found`,
    });
  }

  // Check if patient is admitted
  if (patient.status !== 'Admitted') {
    return res.status(400).json({
      success: false,
      error: 'Cannot issue medicine to discharged patient',
      patient: {
        UHID: patient.UHID,
        name: patient.name,
        status: patient.status,
      },
    });
  }

  // 2. Find medicine by barcode
  const medicine = await Inventory.findOne({ barcode: medicineBarcode });

  if (!medicine) {
    return res.status(404).json({
      success: false,
      error: `Medicine with barcode ${medicineBarcode} not found`,
    });
  }

  // Check medicine availability
  if (medicine.currentStock < quantity) {
    return res.status(400).json({
      success: false,
      error: 'Insufficient stock',
      available: medicine.currentStock,
      requested: quantity,
      medicine: {
        name: medicine.medicineName,
        mg: medicine.mg,
        barcode: medicine.barcode,
      },
    });
  }

  // Check if medicine is expired
  if (medicine.isExpired) {
    return res.status(400).json({
      success: false,
      error: 'Cannot issue expired medicine',
      medicine: {
        name: medicine.medicineName,
        expiryDate: medicine.expiryDate,
      },
    });
  }

  // 3. Verify prescription - CRITICAL SECURITY CHECK
  let prescription;

  if (prescriptionId) {
    // If prescription ID is provided, use it
    prescription = await Prescription.findById(prescriptionId).populate(
      'doctorId',
      'name role'
    );
  } else {
    // Find active prescription for this patient with this medicine
    const prescriptions = await Prescription.find({
      patientId: patient._id,
      isActive: true,
      'medicines.medicineId': medicine._id,
    })
      .populate('doctorId', 'name role')
      .sort({ createdAt: -1 });

    prescription = prescriptions[0]; // Get the most recent prescription
  }

  if (!prescription) {
    return res.status(403).json({
      success: false,
      error: 'NO VALID PRESCRIPTION FOUND',
      message: 'Medicine can only be issued if prescribed by a doctor for this patient',
      patient: {
        UHID: patient.UHID,
        name: patient.name,
      },
      medicine: {
        name: medicine.medicineName,
        barcode: medicine.barcode,
      },
    });
  }

  // Find the specific medicine in the prescription
  const prescribedMedicine = prescription.medicines.find(
    (med) => med.medicineId.toString() === medicine._id.toString()
  );

  if (!prescribedMedicine) {
    return res.status(403).json({
      success: false,
      error: 'MEDICINE NOT PRESCRIBED',
      message: 'This medicine is not prescribed in the provided prescription',
      prescriptionId: prescription._id,
      prescribedBy: prescription.doctorId.name,
    });
  }

  // Check if medicine is already completed
  if (prescribedMedicine.status === 'Completed') {
    return res.status(400).json({
      success: false,
      error: 'Medicine prescription already completed',
      prescribed: prescribedMedicine.qtyPrescribed,
      issued: prescribedMedicine.qtyIssued,
    });
  }

  // Check remaining quantity
  const remainingQty = prescribedMedicine.qtyPrescribed - prescribedMedicine.qtyIssued;

  if (quantity > remainingQty) {
    return res.status(400).json({
      success: false,
      error: 'Requested quantity exceeds prescribed quantity',
      prescribed: prescribedMedicine.qtyPrescribed,
      alreadyIssued: prescribedMedicine.qtyIssued,
      remaining: remainingQty,
      requested: quantity,
    });
  }

  // 4. Verify ward boy and nurse exist and are active
  const wardBoy = await Staff.findOne({
    _id: wardBoyId,
    role: 'WardBoy',
    isActive: true,
  });

  if (!wardBoy) {
    return res.status(404).json({
      success: false,
      error: 'Ward boy not found or inactive',
    });
  }

  const nurse = await Staff.findOne({
    _id: nurseId,
    role: 'Nurse',
    isActive: true,
  });

  if (!nurse) {
    return res.status(404).json({
      success: false,
      error: 'Nurse not found or inactive',
    });
  }

  // 5. Generate 4-digit OTP for ward boy
  const otpCode = generate4DigitOTP();
  const otpExpiry = getOTPExpiry(parseInt(process.env.OTP_EXPIRY_MINUTES) || 15);

  // 6. Create transaction/tracking entry
  const transaction = await Transaction.create({
    patientId: patient._id,
    medicineId: medicine._id,
    prescriptionId: prescription._id,
    wardBoyId: wardBoy._id,
    nurseId: nurse._id,
    quantity: parseInt(quantity),
    otp: {
      code: otpCode,
      isVerified: false,
      expiresAt: otpExpiry,
    },
    deliveryStatus: 'In-Transit',
    remarks: `Issued by ${req.user.name} (${req.user.role})`,
  });

  // 7. Reduce inventory stock
  await medicine.reduceStock(parseInt(quantity));

  // 8. Update prescription medicine status
  await prescription.issueMedicine(prescribedMedicine._id, parseInt(quantity));

  // Populate transaction for response
  await transaction.populate([
    { path: 'patientId', select: 'UHID name bedNumber' },
    { path: 'medicineId', select: 'medicineName mg barcode' },
    { path: 'wardBoyId', select: 'name phone' },
    { path: 'nurseId', select: 'name phone' },
    { path: 'prescriptionId', populate: { path: 'doctorId', select: 'name role' } },
  ]);

  res.status(201).json({
    success: true,
    message: 'Medicine issued successfully. OTP sent to ward boy.',
    data: {
      transaction: {
        id: transaction._id,
        patient: {
          UHID: patient.UHID,
          name: patient.name,
          bedNumber: patient.bedNumber,
        },
        medicine: {
          name: medicine.medicineName,
          mg: medicine.mg,
          barcode: medicine.barcode,
          quantityIssued: quantity,
        },
        prescription: {
          id: prescription._id,
          prescribedBy: prescription.doctorId.name,
          totalPrescribed: prescribedMedicine.qtyPrescribed,
          previouslyIssued: prescribedMedicine.qtyIssued - quantity,
          nowIssued: prescribedMedicine.qtyIssued,
          remaining: prescribedMedicine.qtyPrescribed - prescribedMedicine.qtyIssued,
          status: prescribedMedicine.status,
        },
        wardBoy: {
          id: wardBoy._id,
          name: wardBoy.name,
          phone: wardBoy.phone,
        },
        nurse: {
          id: nurse._id,
          name: nurse.name,
        },
        otp: {
          code: otpCode, // In production, send via SMS instead of response
          expiresAt: otpExpiry,
          validFor: `${process.env.OTP_EXPIRY_MINUTES || 15} minutes`,
        },
        deliveryStatus: 'In-Transit',
        timestamp: transaction.timestamp,
      },
      inventory: {
        previousStock: medicine.currentStock + parseInt(quantity),
        currentStock: medicine.currentStock,
        isLowStock: medicine.isLowStock,
      },
    },
    warning: medicine.isLowStock
      ? `Warning: ${medicine.medicineName} stock is low (${medicine.currentStock} units remaining)`
      : null,
  });
});

/**
 * @desc    Get pending medicine deliveries for ward boy
 * @route   GET /api/issue-medicine/pending/:wardBoyId
 * @access  Private (WardBoy, Nurse, StoreKeeper)
 */
exports.getPendingDeliveries = asyncHandler(async (req, res) => {
  const { wardBoyId } = req.params;

  const pendingDeliveries = await Transaction.findInTransitByWardBoy(wardBoyId);

  res.status(200).json({
    success: true,
    count: pendingDeliveries.length,
    data: pendingDeliveries,
  });
});

/**
 * @desc    Get medicine issuance history
 * @route   GET /api/issue-medicine/history
 * @access  Private
 */
exports.getIssuanceHistory = asyncHandler(async (req, res) => {
  const { UHID, startDate, endDate, status } = req.query;

  let query = {};

  if (UHID) {
    const patient = await Patient.findOne({ UHID });
    if (patient) {
      query.patientId = patient._id;
    }
  }

  if (status) {
    query.deliveryStatus = status;
  }

  if (startDate && endDate) {
    query.timestamp = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  const transactions = await Transaction.find(query)
    .populate('patientId', 'UHID name bedNumber')
    .populate('medicineId', 'medicineName mg barcode')
    .populate('wardBoyId', 'name phone')
    .populate('nurseId', 'name phone')
    .sort({ timestamp: -1 })
    .limit(100);

  res.status(200).json({
    success: true,
    count: transactions.length,
    data: transactions,
  });
});
