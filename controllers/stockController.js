const asyncHandler = require('../middleware/asyncHandler');
const Inventory = require('../models/Inventory');
const StockInward = require('../models/StockInward');

/**
 * @desc    Scan barcode and get medicine details, then add stock
 * @route   POST /api/stock-in
 * @access  Private (StoreKeeper only)
 */
exports.addStockInward = asyncHandler(async (req, res) => {
  const {
    barcode,
    qtyReceived,
    unitPrice,
    mrName,
    invoiceNumber,
    invoicePhotoUrl,
  } = req.body;

  // Validate required fields
  if (!barcode || !qtyReceived || !unitPrice || !mrName || !invoiceNumber) {
    return res.status(400).json({
      success: false,
      error: 'Please provide barcode, quantity, unit price, MR name, and invoice number',
    });
  }

  // Scan barcode and get medicine details
  const medicine = await Inventory.findOne({ barcode });

  if (!medicine) {
    return res.status(404).json({
      success: false,
      error: `Medicine with barcode ${barcode} not found. Please add medicine to inventory first.`,
      suggestion: 'Use POST /api/inventory to add new medicine',
    });
  }

  // Check if medicine is expired
  if (medicine.isExpired) {
    return res.status(400).json({
      success: false,
      error: 'Cannot add expired medicine to stock',
      medicine: {
        name: medicine.medicineName,
        expiryDate: medicine.expiryDate,
      },
    });
  }

  // Create stock inward entry
  const stockInward = await StockInward.create({
    mrName,
    invoiceNumber,
    staffId: req.user._id,
    items: [
      {
        medicineId: medicine._id,
        qtyReceived: parseInt(qtyReceived),
        unitPrice: parseFloat(unitPrice),
      },
    ],
    totalAmount: parseInt(qtyReceived) * parseFloat(unitPrice),
    invoicePhotoUrl: invoicePhotoUrl || undefined,
    status: 'PendingApproval',
  });

  // Populate medicine details
  await stockInward.populate('items.medicineId', 'medicineName mg barcode manufacturer');
  await stockInward.populate('staffId', 'name role');

  res.status(201).json({
    success: true,
    message: 'Stock inward entry created successfully. Pending approval.',
    data: {
      stockInward,
      medicineDetails: {
        name: medicine.medicineName,
        mg: medicine.mg,
        manufacturer: medicine.manufacturer,
        currentStock: medicine.currentStock,
        newStockAfterApproval: medicine.currentStock + parseInt(qtyReceived),
      },
    },
  });
});

/**
 * @desc    Approve stock inward and update inventory
 * @route   PUT /api/stock-in/:id/approve
 * @access  Private (StoreKeeper only)
 */
exports.approveStockInward = asyncHandler(async (req, res) => {
  const stockInward = await StockInward.findById(req.params.id).populate(
    'items.medicineId'
  );

  if (!stockInward) {
    return res.status(404).json({
      success: false,
      error: 'Stock inward entry not found',
    });
  }

  if (stockInward.status === 'Approved') {
    return res.status(400).json({
      success: false,
      error: 'Stock inward already approved',
    });
  }

  // Approve the stock inward
  await stockInward.approve(req.user._id);

  // Update inventory for each item
  const updatedMedicines = [];
  for (const item of stockInward.items) {
    const medicine = await Inventory.findById(item.medicineId);
    if (medicine) {
      await medicine.addStock(item.qtyReceived);
      updatedMedicines.push({
        name: medicine.medicineName,
        previousStock: medicine.currentStock - item.qtyReceived,
        newStock: medicine.currentStock,
        quantityAdded: item.qtyReceived,
      });
    }
  }

  res.status(200).json({
    success: true,
    message: 'Stock inward approved and inventory updated',
    data: {
      stockInward,
      updatedMedicines,
    },
  });
});

/**
 * @desc    Get pending stock inward approvals
 * @route   GET /api/stock-in/pending
 * @access  Private (StoreKeeper only)
 */
exports.getPendingApprovals = asyncHandler(async (req, res) => {
  const pendingApprovals = await StockInward.findPendingApprovals();

  res.status(200).json({
    success: true,
    count: pendingApprovals.length,
    data: pendingApprovals,
  });
});

/**
 * @desc    Get stock inward history
 * @route   GET /api/stock-in/history
 * @access  Private (StoreKeeper only)
 */
exports.getStockInwardHistory = asyncHandler(async (req, res) => {
  const { startDate, endDate, status } = req.query;

  let query = {};

  if (status) {
    query.status = status;
  }

  if (startDate && endDate) {
    query.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  const stockInwards = await StockInward.find(query)
    .populate('staffId', 'name role')
    .populate('approvedBy', 'name role')
    .populate('items.medicineId', 'medicineName mg barcode')
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({
    success: true,
    count: stockInwards.length,
    data: stockInwards,
  });
});
