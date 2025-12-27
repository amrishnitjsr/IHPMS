const asyncHandler = require('../middleware/asyncHandler');
const Inventory = require('../models/Inventory');

/**
 * @desc    Check stock levels and alert for low stock items
 * @route   GET /api/check-stock
 * @access  Private (StoreKeeper, Doctor, Nurse)
 */
exports.checkStockLevels = asyncHandler(async (req, res) => {
  const { threshold } = req.query;

  // Find low stock items (default threshold is 10 from schema)
  const lowStockItems = await Inventory.findLowStock();

  // Find expired medicines
  const expiredMedicines = await Inventory.findExpired();

  // Find medicines expiring soon (within 30 days)
  const expiringSoon = await Inventory.findExpiringSoon(30);

  // Custom threshold check if provided
  let customLowStock = [];
  if (threshold) {
    customLowStock = await Inventory.find({
      currentStock: { $lte: parseInt(threshold) },
    });
  }

  // Separate critical stock (0 units)
  const outOfStock = lowStockItems.filter((item) => item.currentStock === 0);

  res.status(200).json({
    success: true,
    alerts: {
      lowStock: {
        count: lowStockItems.length,
        threshold: 10,
        items: lowStockItems.map((item) => ({
          id: item._id,
          barcode: item.barcode,
          medicineName: item.medicineName,
          mg: item.mg,
          currentStock: item.currentStock,
          lowStockThreshold: item.lowStockThreshold,
          manufacturer: item.manufacturer,
          status: item.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
          urgency: item.currentStock === 0 ? 'CRITICAL' : 'HIGH',
        })),
      },
      outOfStock: {
        count: outOfStock.length,
        items: outOfStock.map((item) => ({
          barcode: item.barcode,
          medicineName: item.medicineName,
          mg: item.mg,
        })),
      },
      expired: {
        count: expiredMedicines.length,
        items: expiredMedicines.map((item) => ({
          id: item._id,
          barcode: item.barcode,
          medicineName: item.medicineName,
          mg: item.mg,
          expiryDate: item.expiryDate,
          currentStock: item.currentStock,
          batchNumber: item.batchNumber,
        })),
      },
      expiringSoon: {
        count: expiringSoon.length,
        within: '30 days',
        items: expiringSoon.map((item) => ({
          id: item._id,
          barcode: item.barcode,
          medicineName: item.medicineName,
          mg: item.mg,
          expiryDate: item.expiryDate,
          currentStock: item.currentStock,
          daysUntilExpiry: Math.ceil(
            (new Date(item.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)
          ),
        })),
      },
    },
    customThreshold: threshold
      ? {
          threshold: parseInt(threshold),
          count: customLowStock.length,
          items: customLowStock,
        }
      : null,
  });
});

/**
 * @desc    Get specific medicine stock details
 * @route   GET /api/check-stock/:barcode
 * @access  Private
 */
exports.getMedicineStock = asyncHandler(async (req, res) => {
  const medicine = await Inventory.findOne({ barcode: req.params.barcode });

  if (!medicine) {
    return res.status(404).json({
      success: false,
      error: 'Medicine not found',
    });
  }

  res.status(200).json({
    success: true,
    data: {
      barcode: medicine.barcode,
      medicineName: medicine.medicineName,
      mg: medicine.mg,
      manufacturer: medicine.manufacturer,
      batchNumber: medicine.batchNumber,
      currentStock: medicine.currentStock,
      lowStockThreshold: medicine.lowStockThreshold,
      pricePerUnit: medicine.pricePerUnit,
      expiryDate: medicine.expiryDate,
      status: {
        isLowStock: medicine.isLowStock,
        isExpired: medicine.isExpired,
        isNearExpiry: medicine.isNearExpiry,
        availability: medicine.currentStock > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK',
      },
    },
  });
});

/**
 * @desc    Add new medicine to inventory
 * @route   POST /api/inventory
 * @access  Private (StoreKeeper only)
 */
exports.addMedicineToInventory = asyncHandler(async (req, res) => {
  const {
    barcode,
    medicineName,
    mg,
    manufacturer,
    batchNumber,
    expiryDate,
    currentStock,
    pricePerUnit,
    lowStockThreshold,
  } = req.body;

  // Check if medicine with barcode already exists
  const existingMedicine = await Inventory.findOne({ barcode });

  if (existingMedicine) {
    return res.status(400).json({
      success: false,
      error: 'Medicine with this barcode already exists',
      existing: {
        medicineName: existingMedicine.medicineName,
        mg: existingMedicine.mg,
        barcode: existingMedicine.barcode,
      },
    });
  }

  // Create new medicine
  const medicine = await Inventory.create({
    barcode,
    medicineName,
    mg,
    manufacturer,
    batchNumber,
    expiryDate,
    currentStock: currentStock || 0,
    pricePerUnit,
    lowStockThreshold: lowStockThreshold || 10,
  });

  res.status(201).json({
    success: true,
    message: 'Medicine added to inventory successfully',
    data: medicine,
  });
});

/**
 * @desc    Update medicine in inventory
 * @route   PUT /api/inventory/:id
 * @access  Private (StoreKeeper only)
 */
exports.updateMedicine = asyncHandler(async (req, res) => {
  let medicine = await Inventory.findById(req.params.id);

  if (!medicine) {
    return res.status(404).json({
      success: false,
      error: 'Medicine not found',
    });
  }

  // Update medicine
  medicine = await Inventory.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Medicine updated successfully',
    data: medicine,
  });
});
