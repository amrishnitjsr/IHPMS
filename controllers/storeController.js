const asyncHandler = require('../middleware/asyncHandler');
const Transaction = require('../models/Transaction');
const StockInward = require('../models/StockInward');
const Inventory = require('../models/Inventory');
const Patient = require('../models/Patient');
const Prescription = require('../models/Prescription');
const MedicineIssue = require('../models/MedicineIssue');

/**
 * @desc    Get daily sales summary
 * @route   GET /api/store/daily-sales
 * @access  Private (Admin, Store Manager)
 */
exports.getDailySales = asyncHandler(async (req, res) => {
  const { date } = req.query;
  
  // Parse date or use today
  const targetDate = date ? new Date(date) : new Date();
  const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
  const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

  // Get all delivered transactions for the day
  const transactions = await Transaction.find({
    deliveryStatus: 'Delivered',
    deliveredAt: { $gte: startOfDay, $lte: endOfDay }
  })
    .populate('medicineId', 'medicineName barcode mg manufacturer pricePerUnit')
    .populate('patientId', 'firstName lastName phone')
    .populate('wardBoyId', 'firstName lastName')
    .sort({ deliveredAt: -1 });

  // Calculate sales summary
  const salesData = transactions.map(transaction => ({
    transactionId: transaction._id,
    medicineName: transaction.medicineId.medicineName,
    barcode: transaction.medicineId.barcode,
    manufacturer: transaction.medicineId.manufacturer,
    dosage: `${transaction.medicineId.mg}mg`,
    quantity: transaction.quantity,
    pricePerUnit: transaction.medicineId.pricePerUnit,
    totalPrice: transaction.quantity * transaction.medicineId.pricePerUnit,
    patientName: `${transaction.patientId.firstName} ${transaction.patientId.lastName}`,
    wardBoy: `${transaction.wardBoyId.firstName} ${transaction.wardBoyId.lastName}`,
    deliveredAt: transaction.deliveredAt
  }));

  const totalSales = salesData.reduce((sum, item) => sum + item.totalPrice, 0);
  const totalQuantity = salesData.reduce((sum, item) => sum + item.quantity, 0);
  const totalTransactions = salesData.length;

  res.status(200).json({
    success: true,
    date: startOfDay.toISOString().split('T')[0],
    summary: {
      totalSales,
      totalQuantity,
      totalTransactions,
      uniqueMedicines: new Set(salesData.map(s => s.medicineName)).size
    },
    sales: salesData
  });
});

/**
 * @desc    Get monthly sales summary
 * @route   GET /api/store/monthly-sales
 * @access  Private (Admin, Store Manager)
 */
exports.getMonthlySales = asyncHandler(async (req, res) => {
  const { month, year } = req.query;
  
  const targetYear = year ? parseInt(year) : new Date().getFullYear();
  const targetMonth = month ? parseInt(month) - 1 : new Date().getMonth();
  
  const startOfMonth = new Date(targetYear, targetMonth, 1);
  const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

  // Get all delivered transactions for the month
  const transactions = await Transaction.find({
    deliveryStatus: 'Delivered',
    deliveredAt: { $gte: startOfMonth, $lte: endOfMonth }
  })
    .populate('medicineId', 'medicineName barcode mg manufacturer pricePerUnit')
    .populate('patientId', 'firstName lastName')
    .populate('wardBoyId', 'firstName lastName')
    .sort({ deliveredAt: -1 });

  // Group by day
  const dailyBreakdown = {};
  
  transactions.forEach(transaction => {
    const date = new Date(transaction.deliveredAt).toISOString().split('T')[0];
    if (!dailyBreakdown[date]) {
      dailyBreakdown[date] = {
        transactions: 0,
        quantity: 0,
        totalAmount: 0,
        medicines: []
      };
    }
    
    const amount = transaction.quantity * transaction.medicineId.pricePerUnit;
    dailyBreakdown[date].transactions += 1;
    dailyBreakdown[date].quantity += transaction.quantity;
    dailyBreakdown[date].totalAmount += amount;
    dailyBreakdown[date].medicines.push({
      name: transaction.medicineId.medicineName,
      quantity: transaction.quantity,
      amount
    });
  });

  const totalSales = transactions.reduce((sum, t) => sum + (t.quantity * t.medicineId.pricePerUnit), 0);
  const totalQuantity = transactions.reduce((sum, t) => sum + t.quantity, 0);

  res.status(200).json({
    success: true,
    month: targetMonth + 1,
    year: targetYear,
    summary: {
      totalSales,
      totalQuantity,
      totalTransactions: transactions.length,
      uniqueMedicines: new Set(transactions.map(t => t.medicineId.medicineName)).size,
      daysWithSales: Object.keys(dailyBreakdown).length
    },
    dailyBreakdown
  });
});

/**
 * @desc    Get daily stock inward summary
 * @route   GET /api/store/daily-stock-inward
 * @access  Private (Admin, Store Manager)
 */
exports.getDailyStockInward = asyncHandler(async (req, res) => {
  const { date } = req.query;
  
  const targetDate = date ? new Date(date) : new Date();
  const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
  const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

  // Get all approved stock inward for the day
  const stockInwards = await StockInward.find({
    status: 'Approved',
    approvedAt: { $gte: startOfDay, $lte: endOfDay }
  })
    .populate('items.medicineId', 'medicineName barcode mg manufacturer')
    .populate('staffId', 'firstName lastName')
    .populate('approvedBy', 'firstName lastName')
    .sort({ approvedAt: -1 });

  // Process stock inward data
  const stockData = [];
  stockInwards.forEach(stock => {
    stock.items.forEach(item => {
      stockData.push({
        stockInwardId: stock._id,
        invoiceNumber: stock.invoiceNumber,
        mrName: stock.mrName,
        medicineName: item.medicineId.medicineName,
        barcode: item.medicineId.barcode,
        manufacturer: item.medicineId.manufacturer,
        dosage: `${item.medicineId.mg}mg`,
        quantity: item.qtyReceived,
        unitPrice: item.unitPrice,
        totalPrice: item.qtyReceived * item.unitPrice,
        staffName: `${stock.staffId.firstName} ${stock.staffId.lastName}`,
        approvedBy: `${stock.approvedBy.firstName} ${stock.approvedBy.lastName}`,
        approvedAt: stock.approvedAt
      });
    });
  });

  const totalPurchaseAmount = stockData.reduce((sum, item) => sum + item.totalPrice, 0);
  const totalQuantity = stockData.reduce((sum, item) => sum + item.quantity, 0);

  res.status(200).json({
    success: true,
    date: startOfDay.toISOString().split('T')[0],
    summary: {
      totalPurchaseAmount,
      totalQuantity,
      totalInvoices: stockInwards.length,
      uniqueMedicines: new Set(stockData.map(s => s.medicineName)).size
    },
    stockInward: stockData
  });
});

/**
 * @desc    Get monthly stock inward summary
 * @route   GET /api/store/monthly-stock-inward
 * @access  Private (Admin, Store Manager)
 */
exports.getMonthlyStockInward = asyncHandler(async (req, res) => {
  const { month, year } = req.query;
  
  const targetYear = year ? parseInt(year) : new Date().getFullYear();
  const targetMonth = month ? parseInt(month) - 1 : new Date().getMonth();
  
  const startOfMonth = new Date(targetYear, targetMonth, 1);
  const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

  // Get all approved stock inward for the month
  const stockInwards = await StockInward.find({
    status: 'Approved',
    approvedAt: { $gte: startOfMonth, $lte: endOfMonth }
  })
    .populate('items.medicineId', 'medicineName barcode mg')
    .populate('staffId', 'firstName lastName')
    .sort({ approvedAt: -1 });

  // Group by day
  const dailyBreakdown = {};
  
  stockInwards.forEach(stock => {
    const date = new Date(stock.approvedAt).toISOString().split('T')[0];
    if (!dailyBreakdown[date]) {
      dailyBreakdown[date] = {
        invoices: 0,
        quantity: 0,
        totalAmount: 0,
        medicines: []
      };
    }
    
    stock.items.forEach(item => {
      const amount = item.qtyReceived * item.unitPrice;
      dailyBreakdown[date].invoices += 1;
      dailyBreakdown[date].quantity += item.qtyReceived;
      dailyBreakdown[date].totalAmount += amount;
      dailyBreakdown[date].medicines.push({
        name: item.medicineId.medicineName,
        quantity: item.qtyReceived,
        amount
      });
    });
  });

  const totalAmount = stockInwards.reduce((sum, stock) => sum + stock.totalAmount, 0);
  const totalQuantity = stockInwards.reduce((sum, stock) => {
    return sum + stock.items.reduce((itemSum, item) => itemSum + item.qtyReceived, 0);
  }, 0);

  res.status(200).json({
    success: true,
    month: targetMonth + 1,
    year: targetYear,
    summary: {
      totalPurchaseAmount: totalAmount,
      totalQuantity,
      totalInvoices: stockInwards.length,
      daysWithStock: Object.keys(dailyBreakdown).length
    },
    dailyBreakdown
  });
});

/**
 * @desc    Export sales data to CSV
 * @route   GET /api/store/export-sales
 * @access  Private (Admin, Store Manager)
 */
exports.exportSales = asyncHandler(async (req, res) => {
  const { startDate, endDate, type = 'daily' } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date();
  const end = endDate ? new Date(endDate) : new Date();
  
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  const transactions = await Transaction.find({
    deliveryStatus: 'Delivered',
    deliveredAt: { $gte: start, $lte: end }
  })
    .populate('medicineId', 'medicineName barcode mg manufacturer pricePerUnit')
    .populate('patientId', 'firstName lastName phone')
    .populate('wardBoyId', 'firstName lastName')
    .sort({ deliveredAt: 1 });

  // Generate CSV
  let csv = 'Date,Medicine Name,Barcode,Dosage,Manufacturer,Quantity,Price Per Unit,Total Price,Patient Name,Ward Boy,Delivered At\n';
  
  transactions.forEach(transaction => {
    const totalPrice = transaction.quantity * transaction.medicineId.pricePerUnit;
    csv += `${new Date(transaction.deliveredAt).toISOString().split('T')[0]},`;
    csv += `"${transaction.medicineId.medicineName}",`;
    csv += `${transaction.medicineId.barcode},`;
    csv += `${transaction.medicineId.mg}mg,`;
    csv += `"${transaction.medicineId.manufacturer}",`;
    csv += `${transaction.quantity},`;
    csv += `${transaction.medicineId.pricePerUnit.toFixed(2)},`;
    csv += `${totalPrice.toFixed(2)},`;
    csv += `"${transaction.patientId.firstName} ${transaction.patientId.lastName}",`;
    csv += `"${transaction.wardBoyId.firstName} ${transaction.wardBoyId.lastName}",`;
    csv += `${new Date(transaction.deliveredAt).toLocaleString()}\n`;
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="sales_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}.csv"`);
  res.status(200).send(csv);
});

/**
 * @desc    Export stock inward data to CSV
 * @route   GET /api/store/export-stock-inward
 * @access  Private (Admin, Store Manager)
 */
exports.exportStockInward = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date();
  const end = endDate ? new Date(endDate) : new Date();
  
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  const stockInwards = await StockInward.find({
    status: 'Approved',
    approvedAt: { $gte: start, $lte: end }
  })
    .populate('items.medicineId', 'medicineName barcode mg manufacturer')
    .populate('staffId', 'firstName lastName')
    .populate('approvedBy', 'firstName lastName')
    .sort({ approvedAt: 1 });

  // Generate CSV
  let csv = 'Date,Invoice Number,MR Name,Medicine Name,Barcode,Dosage,Manufacturer,Quantity Received,Unit Price,Total Price,Staff Name,Approved By,Approved At\n';
  
  stockInwards.forEach(stock => {
    stock.items.forEach(item => {
      const totalPrice = item.qtyReceived * item.unitPrice;
      csv += `${new Date(stock.approvedAt).toISOString().split('T')[0]},`;
      csv += `${stock.invoiceNumber},`;
      csv += `"${stock.mrName}",`;
      csv += `"${item.medicineId.medicineName}",`;
      csv += `${item.medicineId.barcode},`;
      csv += `${item.medicineId.mg}mg,`;
      csv += `"${item.medicineId.manufacturer}",`;
      csv += `${item.qtyReceived},`;
      csv += `${item.unitPrice.toFixed(2)},`;
      csv += `${totalPrice.toFixed(2)},`;
      csv += `"${stock.staffId.firstName} ${stock.staffId.lastName}",`;
      csv += `"${stock.approvedBy.firstName} ${stock.approvedBy.lastName}",`;
      csv += `${new Date(stock.approvedAt).toLocaleString()}\n`;
    });
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="stock_inward_${start.toISOString().split('T')[0]}_to_${end.toISOString().split('T')[0]}.csv"`);
  res.status(200).send(csv);
});

/**
 * @desc    Issue medicines to a patient
 * @route   POST /api/store/issue-medicines
 * @access  Private (Admin, Store Manager)
 */
exports.issueMedicines = asyncHandler(async (req, res) => {
  const { patientId, admissionId, prescriptionId, medicines, totalAmount, issuedBy, issueDate, issueType, paymentDetails } = req.body;

  console.log('Received issue medicines request:', JSON.stringify(req.body, null, 2));

  // issueType can be: 'admitted', 'post-discharge', 'pharmacy-only', or 'walk-in'
  const recordType = issueType || 'pharmacy-only';

  // ========================================
  // VALIDATE REQUIRED FIELDS
  // ========================================

  // 1. Patient ID - ALWAYS REQUIRED
  if (!patientId) {
    console.log('Validation failed: Missing patientId');
    return res.status(400).json({ success: false, error: 'Patient ID is required' });
  }

  // 2. Medicines - ALWAYS REQUIRED
  if (!medicines || !Array.isArray(medicines) || medicines.length === 0) {
    console.log('Validation failed: Missing or empty medicines array');
    return res.status(400).json({ success: false, error: 'At least one medicine is required' });
  }

  // 3. Validate each medicine
  for (let i = 0; i < medicines.length; i++) {
    const med = medicines[i];
    if (!med.medicineName || !med.medicineName.trim()) {
      console.log(`Validation failed: Medicine ${i} missing name`);
      return res.status(400).json({ success: false, error: `Medicine ${i + 1} must have a name` });
    }
    if (!med.quantity || parseFloat(med.quantity) <= 0) {
      console.log(`Validation failed: Medicine ${i} invalid quantity:`, med.quantity);
      return res.status(400).json({ success: false, error: `Medicine ${i + 1} must have quantity > 0` });
    }
    if (!med.price || parseFloat(med.price) <= 0) {
      console.log(`Validation failed: Medicine ${i} invalid price:`, med.price);
      return res.status(400).json({ success: false, error: `Medicine ${i + 1} must have price > 0` });
    }
  }

  // 4. Total Amount - ALWAYS REQUIRED
  if (!totalAmount || parseFloat(totalAmount) <= 0) {
    console.log('Validation failed: Invalid totalAmount:', totalAmount);
    return res.status(400).json({ success: false, error: 'Total amount must be greater than 0' });
  }

  // 5. Issued By - ALWAYS REQUIRED
  if (!issuedBy || !issuedBy.trim()) {
    console.log('Validation failed: Missing issuedBy');
    return res.status(400).json({ success: false, error: 'Issued by field is required' });
  }

  // 6. Payment Details - ALWAYS REQUIRED
  if (!paymentDetails || typeof paymentDetails !== 'object') {
    console.log('Validation failed: Missing paymentDetails object');
    return res.status(400).json({ success: false, error: 'Payment details are required' });
  }

  if (!paymentDetails.paymentMode || !paymentDetails.paymentMode.trim()) {
    console.log('Validation failed: Missing paymentMode');
    return res.status(400).json({ success: false, error: 'Payment mode is required' });
  }

  if (paymentDetails.finalAmount === undefined || paymentDetails.finalAmount === null || parseFloat(paymentDetails.finalAmount) < 0) {
    console.log('Validation failed: Invalid finalAmount:', paymentDetails.finalAmount);
    return res.status(400).json({ success: false, error: 'Valid final amount is required' });
  }

  // Validate paymentStatus
  if (!paymentDetails.paymentStatus || !['paid', 'partial', 'unpaid'].includes(paymentDetails.paymentStatus)) {
    console.log('Validation failed: Invalid paymentStatus:', paymentDetails.paymentStatus);
    return res.status(400).json({ success: false, error: 'Valid payment status is required (paid/partial/unpaid)' });
  }

  // 7. Conditional Validation Based on Issue Type
  if (recordType === 'admitted' && !admissionId) {
    console.log('Validation failed: admissionId required for admitted patients');
    return res.status(400).json({ success: false, error: 'Admission ID is required for admitted patients' });
  }

  console.log('✓ All validations passed');

  // ========================================
  // PROCEED WITH MEDICINE ISSUE
  // ========================================

  // Generate unique receipt number (MED-YYYYMMDD-XXXX format)
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const receiptNumber = `MED-${dateStr}-${randomNum}`;
  const billNumber = `BILL-${dateStr}-${randomNum}`;

  // Create medicine issue record with payment details
  const medicineIssueData = {
    patientId,
    admissionId: admissionId || null,
    prescriptionId: prescriptionId || null,
    issueType: recordType,
    medicines: medicines.map(med => ({
      medicineId: med.medicineId || null,
      medicineName: med.medicineName,
      quantity: med.quantity,
      price: med.price,
      totalPrice: med.totalPrice,
      dosage: med.dosage || '',
      frequency: med.frequency || ''
    })),
    totalAmount,
    discount: paymentDetails.discount || 0,
    finalAmount: paymentDetails.finalAmount || totalAmount,
    paymentMode: paymentDetails.paymentMode,
    amountPaid: paymentDetails.amountPaid || 0,
    dueAmount: paymentDetails.dueAmount || 0,
    paymentStatus: paymentDetails.paymentStatus || 'unpaid',
    issuedBy,
    issueDate: issueDate || new Date(),
    receiptNumber,
    billNumber
  };

  console.log('Creating medicine issue record:', medicineIssueData);

  // Check if MedicineIssue model exists, if not create temporary collection
  let medicineIssue;
  try {
    const MedicineIssue = require('../models/MedicineIssue');
    medicineIssue = await MedicineIssue.create(medicineIssueData);
    console.log('✓ Medicine issue record created successfully');
  } catch (error) {
    console.error('Error creating medicine issue:', error);
    return res.status(500).json({ 
      success: false,
      error: 'Failed to create medicine issue record',
      details: error.message 
    });
  }

  // If model creation failed, try alternate approach
  if (!medicineIssue) {
    try {
      // If model doesn't exist, store in a generic collection
      const mongoose = require('mongoose');
      const MedicineIssueSchema = new mongoose.Schema({
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
        admissionId: String,
        prescriptionId: String,
        medicines: [{
          medicineId: String,
          medicineName: String,
          quantity: Number,
          price: Number,
          totalPrice: Number,
          dosage: String,
          frequency: String
        }],
        totalAmount: Number,
        issuedBy: String,
        issueDate: { type: Date, default: Date.now },
        receiptNumber: String
      }, { timestamps: true });
      
      const MedicineIssue = mongoose.model('MedicineIssue', MedicineIssueSchema);
      medicineIssue = await MedicineIssue.create(medicineIssueData);
    } catch (error) {
      console.error('Failed to create medicine issue with alternate approach:', error);
      return res.status(500).json({ 
        success: false,
        error: 'Failed to save medicine issue',
        details: error.message 
      });
    }
  }

  // Update admission billing (ONLY if issueType is 'admitted')
  if (recordType === 'admitted' && admissionId) {
    try {
      const Admission = require('../models/Admission');
      const admission = await Admission.findOne({ admissionId });
      
      if (admission) {
        // Add medicine charges to admission
        if (!admission.medicineCharges) {
          admission.medicineCharges = [];
        }
        
        admission.medicineCharges.push({
          date: issueDate || new Date(),
          medicines,
          totalAmount: paymentDetails.finalAmount || totalAmount,
          receiptNumber,
          billNumber,
          issuedBy
        });
        
        // Update total billing
        if (admission.totalBilling !== undefined) {
          admission.totalBilling = (admission.totalBilling || 0) + (paymentDetails.finalAmount || totalAmount);
        }
        
        await admission.save();
      }
    } catch (error) {
      console.log('Admission billing update skipped:', error.message);
    }
  }

  // Log audit trail
  try {
    const auditTrail = require('../utils/auditTrail');
    await auditTrail.logActivity({
      userId: req.user._id,
      action: 'ISSUE_MEDICINES',
      resourceType: 'MedicineIssue',
      resourceId: medicineIssue._id,
      details: {
        patientId,
        admissionId,
        medicineCount: medicines.length,
        totalAmount,
        receiptNumber
      }
    });
  } catch (error) {
    console.log('Audit log skipped:', error.message);
  }

  console.log('✓ Medicine issue completed successfully');

  // Return standardized success response
  res.status(201).json({
    success: true,
    message: 'Medicines issued successfully',
    receiptNumber,
    billNumber,
    paymentStatus: paymentDetails.paymentStatus || 'unpaid',
    medicineIssue: {
      _id: medicineIssue._id,
      patientId: medicineIssue.patientId,
      receiptNumber: medicineIssue.receiptNumber,
      billNumber: medicineIssue.billNumber,
      finalAmount: medicineIssue.finalAmount,
      paymentStatus: medicineIssue.paymentStatus,
      issueDate: medicineIssue.issueDate
    }
  });
});

/**
 * @desc    Get medicine issue history for an admission
 * @route   GET /api/store/medicine-history/:admissionId
 * @access  Private (Admin, Store Manager)
 */
exports.getMedicineHistory = asyncHandler(async (req, res) => {
  const { admissionId } = req.params;

  try {
    const MedicineIssue = require('../models/MedicineIssue');
    const medicineIssues = await MedicineIssue.find({ admissionId }).sort({ issueDate: -1 });
    
    // Flatten medicines for display
    const history = [];
    medicineIssues.forEach(issue => {
      issue.medicines.forEach(med => {
        history.push({
          issueDate: issue.issueDate,
          medicineName: med.medicineName,
          quantity: med.quantity,
          totalPrice: med.totalPrice,
          issuedBy: issue.issuedBy,
          receiptNumber: issue.receiptNumber
        });
      });
    });

    res.status(200).json(history);
  } catch (error) {
    // If model doesn't exist, return empty array
    res.status(200).json([]);
  }
});

/**
 * @desc    Get all admissions (for patient search)
 * @route   GET /api/store/admissions
 * @access  Private (Admin, Store Manager)
 */
exports.getAllAdmissions = asyncHandler(async (req, res) => {
  try {
    const Admission = require('../models/Admission');
    
    // Fetch all active admissions with patient details
    const admissions = await Admission.find({ status: 'Active' })
      .populate('patientId', 'patientId firstName lastName dateOfBirth gender')
      .populate('assignedDoctor', 'firstName lastName')
      .sort({ admissionDate: -1 });

    res.status(200).json(admissions);
  } catch (error) {
    console.error('Error fetching admissions:', error);
    res.status(500).json({ error: 'Failed to fetch admissions' });
  }
});

/**
 * @desc    Create walk-in patient (temporary pharmacy-only record)
 * @route   POST /api/store/walk-in-patient
 * @access  Private (Store Manager)
 */
exports.createWalkInPatient = asyncHandler(async (req, res) => {
  const { firstName, mobileNumber } = req.body;

  if (!firstName || !firstName.trim()) {
    return res.status(400).json({ error: 'Patient name is required' });
  }

  // Generate unique IDs for walk-in patient
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  const walkInId = `WALK-${timestamp}-${random}`;
  const uhid = `UHID-WALK-${timestamp}-${random}`;

  // Create walk-in patient record with minimal required fields
  const walkInPatient = await Patient.create({
    patientId: walkInId,
    UHID: uhid,
    firstName: firstName.trim(),
    lastName: 'Walk-in',
    mobileNumber: mobileNumber?.trim() || '0000000000',
    dateOfBirth: new Date('2000-01-01'),
    gender: 'Other',
    status: 'Active',
    address: {
      street: 'Walk-in',
      city: 'N/A',
      state: 'N/A',
      pincode: '000000',
      country: 'India'
    }
  });

  res.status(201).json({
    success: true,
    message: 'Walk-in patient created successfully',
    patient: walkInPatient
  });
});

/**
 * @desc    Get all medicine bills for a patient (for staff discharge)
 * @route   GET /api/store/patient-medicine-bills/:patientId
 * @access  Private (Staff, Store Manager, Admin)
 */
exports.getPatientMedicineBills = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  if (!patientId) {
    return res.status(400).json({ error: 'Patient ID is required' });
  }

  try {
    const MedicineIssue = require('../models/MedicineIssue');
    
    // Fetch all medicine bills for this patient
    const medicineBills = await MedicineIssue.find({ patientId })
      .sort({ issueDate: -1 })
      .lean();

    // Calculate totals
    const totalAmount = medicineBills.reduce((sum, bill) => sum + (bill.finalAmount || bill.totalAmount || 0), 0);
    const totalPaid = medicineBills.reduce((sum, bill) => sum + (bill.amountPaid || 0), 0);
    const totalDue = medicineBills.reduce((sum, bill) => sum + (bill.dueAmount || 0), 0);

    res.status(200).json({
      success: true,
      count: medicineBills.length,
      totalAmount,
      totalPaid,
      totalDue,
      bills: medicineBills.map(bill => ({
        _id: bill._id,
        billNumber: bill.billNumber,
        receiptNumber: bill.receiptNumber,
        issueDate: bill.issueDate,
        issueType: bill.issueType,
        medicines: bill.medicines,
        totalAmount: bill.totalAmount,
        discount: bill.discount || 0,
        finalAmount: bill.finalAmount || bill.totalAmount,
        paymentMode: bill.paymentMode,
        amountPaid: bill.amountPaid || 0,
        dueAmount: bill.dueAmount || 0,
        paymentStatus: bill.paymentStatus || 'unpaid',
        issuedBy: bill.issuedBy
      }))
    });
  } catch (error) {
    console.error('Error fetching patient medicine bills:', error);
    res.status(500).json({ error: 'Failed to fetch medicine bills' });
  }
});

/**
 * @desc    Get daily medicine revenue (for admin dashboard)
 * @route   GET /api/store/daily-medicine-revenue
 * @access  Private (Admin)
 */
exports.getDailyMedicineRevenue = asyncHandler(async (req, res) => {
  const { startDate, endDate, period } = req.query;
  
  let startOfPeriod, endOfPeriod;

  if (period === 'today') {
    const today = new Date();
    startOfPeriod = new Date(today.setHours(0, 0, 0, 0));
    endOfPeriod = new Date(today.setHours(23, 59, 59, 999));
  } else if (period === 'last7days') {
    const today = new Date();
    endOfPeriod = new Date(today.setHours(23, 59, 59, 999));
    startOfPeriod = new Date(today);
    startOfPeriod.setDate(startOfPeriod.getDate() - 6);
    startOfPeriod.setHours(0, 0, 0, 0);
  } else if (period === 'last30days') {
    const today = new Date();
    endOfPeriod = new Date(today.setHours(23, 59, 59, 999));
    startOfPeriod = new Date(today);
    startOfPeriod.setDate(startOfPeriod.getDate() - 29);
    startOfPeriod.setHours(0, 0, 0, 0);
  } else if (startDate && endDate) {
    // Custom date range
    startOfPeriod = new Date(startDate);
    startOfPeriod.setHours(0, 0, 0, 0);
    endOfPeriod = new Date(endDate);
    endOfPeriod.setHours(23, 59, 59, 999);
  } else {
    // Default to today
    const today = new Date();
    startOfPeriod = new Date(today.setHours(0, 0, 0, 0));
    endOfPeriod = new Date(today.setHours(23, 59, 59, 999));
  }

  try {
    const MedicineIssue = require('../models/MedicineIssue');
    
    // Fetch all medicine bills for the period - ONLY AGGREGATED DATA
    const bills = await MedicineIssue.find({
      issueDate: { $gte: startOfPeriod, $lte: endOfPeriod }
    }).select('finalAmount totalAmount amountPaid dueAmount discount paymentStatus issueType issueDate')
      .lean();

    // Calculate aggregated revenue (NO patient or receipt details sent to admin)
    const totalBills = bills.length;
    const totalRevenue = bills.reduce((sum, bill) => sum + (bill.finalAmount || bill.totalAmount || 0), 0);
    const totalPaid = bills.reduce((sum, bill) => sum + (bill.amountPaid || 0), 0);
    const totalDue = bills.reduce((sum, bill) => sum + (bill.dueAmount || 0), 0);
    const totalDiscount = bills.reduce((sum, bill) => sum + (bill.discount || 0), 0);

    // Count by payment status
    const paidBills = bills.filter(b => b.paymentStatus === 'paid').length;
    const partialBills = bills.filter(b => b.paymentStatus === 'partial').length;
    const unpaidBills = bills.filter(b => b.paymentStatus === 'unpaid').length;

    // Count by issue type
    const admittedCount = bills.filter(b => b.issueType === 'admitted').length;
    const postDischargeCount = bills.filter(b => b.issueType === 'post-discharge').length;
    const pharmacyCount = bills.filter(b => b.issueType === 'pharmacy-only').length;
    const walkInCount = bills.filter(b => b.issueType === 'walk-in').length;

    // ADMIN RECEIVES ONLY STATISTICS - NO DETAILED RECORDS
    res.status(200).json({
      success: true,
      period: period || 'custom',
      startDate: startOfPeriod.toISOString().split('T')[0],
      endDate: endOfPeriod.toISOString().split('T')[0],
      summary: {
        totalBills,
        totalRevenue,
        totalPaid,
        totalDue,
        totalDiscount
      },
      paymentStatus: {
        paid: paidBills,
        partial: partialBills,
        unpaid: unpaidBills
      },
      issueTypes: {
        admitted: admittedCount,
        postDischarge: postDischargeCount,
        pharmacy: pharmacyCount,
        walkIn: walkInCount
      }
    });
  } catch (error) {
    console.error('Error fetching medicine revenue:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch medicine revenue data',
      details: error.message
    });
  }
});

/**
 * @desc    Get all medicine issues with search functionality
 * @route   GET /api/store/all-medicine-issues
 * @access  Private (Admin, Store Manager)
 */
exports.getAllMedicineIssues = asyncHandler(async (req, res) => {
  try {
    const { 
      search = '', 
      page = 1, 
      limit = 50, 
      paymentStatus = '', 
      issueType = '',
      sortBy = 'issueDate',
      sortOrder = 'desc',
      period = '',
      startDate = '',
      endDate = ''
    } = req.query;

    const MedicineIssue = require('../models/MedicineIssue');
    
    // Build search query
    const searchQuery = {};
    
    // Add date filter
    if (period || (startDate && endDate)) {
      let startOfPeriod, endOfPeriod;

      if (period === 'today') {
        const today = new Date();
        startOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
        endOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
      } else if (period === 'last7days') {
        const today = new Date();
        endOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
        startOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6, 0, 0, 0, 0);
      } else if (period === 'last30days') {
        const today = new Date();
        endOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
        startOfPeriod = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29, 0, 0, 0, 0);
      } else if (startDate && endDate) {
        startOfPeriod = new Date(startDate);
        startOfPeriod.setHours(0, 0, 0, 0);
        endOfPeriod = new Date(endDate);
        endOfPeriod.setHours(23, 59, 59, 999);
      }

      if (startOfPeriod && endOfPeriod) {
        searchQuery.issueDate = { $gte: startOfPeriod, $lte: endOfPeriod };
      }
    }
    
    // Add payment status filter
    if (paymentStatus && paymentStatus !== 'all') {
      searchQuery.paymentStatus = paymentStatus;
    }
    
    // Add issue type filter
    if (issueType && issueType !== 'all') {
      searchQuery.issueType = issueType;
    }
    
    // Build search conditions for patient data
    let searchConditions = [];
    if (search && search.trim()) {
      const searchTerm = search.trim();
      searchConditions = [
        { receiptNumber: new RegExp(searchTerm, 'i') },
        { billNumber: new RegExp(searchTerm, 'i') }
      ];
    }
    
    // If we have search conditions, add them to the query
    if (searchConditions.length > 0) {
      searchQuery.$or = searchConditions;
    }
    
    // Build sort object
    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate skip value for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // OPTIMIZED: Execute query with minimal fields and efficient population
    const [medicineIssues, totalCount] = await Promise.all([
      MedicineIssue.find(searchQuery)
        .select('receiptNumber billNumber patientId issueDate issueType totalAmount finalAmount amountPaid dueAmount discount paymentStatus paymentMode medicines issuedBy')
        .populate('patientId', 'firstName lastName patientId mobileNumber')
        .sort(sortObj)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      MedicineIssue.countDocuments(searchQuery)
    ]);
    
    // OPTIMIZED: Format the response data with early return
    const formattedIssues = medicineIssues.map(issue => ({
      _id: issue._id,
      receiptNumber: issue.receiptNumber,
      billNumber: issue.billNumber,
      patientId: issue.patientId?.patientId || 'N/A',
      patientName: issue.patientId ? `${issue.patientId.firstName} ${issue.patientId.lastName}` : 'Unknown Patient',
      patientPhone: issue.patientId?.mobileNumber || 'N/A',
      issueDate: issue.issueDate,
      issueType: issue.issueType,
      totalAmount: issue.totalAmount,
      finalAmount: issue.finalAmount,
      amountPaid: issue.amountPaid || 0,
      dueAmount: issue.dueAmount || 0,
      discount: issue.discount || 0,
      paymentStatus: issue.paymentStatus,
      paymentMode: issue.paymentMode,
      medicineCount: issue.medicines?.length || 0,
      issuedBy: issue.issuedBy
    }));
    
    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;
    
    res.status(200).json({
      success: true,
      count: formattedIssues.length,
      totalCount,
      totalPages,
      currentPage: parseInt(page),
      hasNextPage,
      hasPrevPage,
      data: formattedIssues
    });
    
  } catch (error) {
    console.error('Error fetching all medicine issues:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch medicine issues',
      details: error.message
    });
  }
});

/**
 * @desc    Get detailed medicine issue record
 * @route   GET /api/store/medicine-issue/:issueId
 * @access  Private (Admin, Store Manager)
 */
exports.getMedicineIssueDetail = asyncHandler(async (req, res) => {
  try {
    const { issueId } = req.params;
    
    if (!issueId) {
      return res.status(400).json({
        success: false,
        error: 'Issue ID is required'
      });
    }
    
    const MedicineIssue = require('../models/MedicineIssue');
    
    // OPTIMIZED: Use findById with select and lean for better performance
    const medicineIssue = await MedicineIssue.findById(issueId)
      .select('-__v')
      .populate('patientId', 'firstName lastName patientId mobileNumber dateOfBirth gender')
      .lean();
    
    if (!medicineIssue) {
      return res.status(404).json({
        success: false,
        error: 'Medicine issue record not found'
      });
    }
    
    // OPTIMIZED: Pre-calculate age once
    const patientAge = medicineIssue.patientId?.dateOfBirth ? 
      new Date().getFullYear() - new Date(medicineIssue.patientId.dateOfBirth).getFullYear() : 
      'N/A';
    
    // Format the detailed response
    const detailedRecord = {
      _id: medicineIssue._id,
      receiptNumber: medicineIssue.receiptNumber,
      billNumber: medicineIssue.billNumber,
      issueDate: medicineIssue.issueDate,
      issueType: medicineIssue.issueType,
      
      // Patient information
      patient: {
        _id: medicineIssue.patientId?._id,
        patientId: medicineIssue.patientId?.patientId || 'N/A',
        name: medicineIssue.patientId ? 
          `${medicineIssue.patientId.firstName} ${medicineIssue.patientId.lastName}` : 
          'Unknown Patient',
        phone: medicineIssue.patientId?.mobileNumber || 'N/A',
        age: patientAge,
        gender: medicineIssue.patientId?.gender || 'N/A'
      },
      
      // Medicine details
      medicines: medicineIssue.medicines || [],
      
      // Billing information
      billing: {
        totalAmount: medicineIssue.totalAmount,
        discount: medicineIssue.discount || 0,
        finalAmount: medicineIssue.finalAmount,
        paymentMode: medicineIssue.paymentMode,
        amountPaid: medicineIssue.amountPaid || 0,
        dueAmount: medicineIssue.dueAmount || 0,
        paymentStatus: medicineIssue.paymentStatus
      },
      
      // Metadata
      issuedBy: medicineIssue.issuedBy,
      admissionId: medicineIssue.admissionId,
      prescriptionId: medicineIssue.prescriptionId,
      createdAt: medicineIssue.createdAt,
      updatedAt: medicineIssue.updatedAt
    };
    
    res.status(200).json({
      success: true,
      data: detailedRecord
    });
    
  } catch (error) {
    console.error('Error fetching medicine issue detail:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch medicine issue detail',
      details: error.message
    });
  }
});
