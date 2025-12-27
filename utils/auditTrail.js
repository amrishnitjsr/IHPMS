/**
 * Audit Trail Service
 * Tracks all system activities with color-coded status
 */

const Transaction = require('../models/Transaction');
const StockInward = require('../models/StockInward');
const Prescription = require('../models/Prescription');

/**
 * Color coding system
 */
const STATUS_COLORS = {
  GREEN: 'green',   // Verified/Delivered/Approved
  AMBER: 'amber',   // In-Transit/Pending
  RED: 'red'        // Missing/Rejected/Expired
};

/**
 * Add audit entry to transaction
 * @param {string} transactionId - Transaction ID
 * @param {Object} auditEntry - Audit entry details
 */
const addTransactionAudit = async (transactionId, auditEntry) => {
  try {
    const transaction = await Transaction.findById(transactionId);
    
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // Add to audit trail if it exists, otherwise create auditLog array
    if (!transaction.auditLog) {
      transaction.auditLog = [];
    }

    transaction.auditLog.push({
      timestamp: new Date(),
      action: auditEntry.action,
      performedBy: auditEntry.performedBy,
      performedByName: auditEntry.performedByName,
      performedByRole: auditEntry.performedByRole,
      details: auditEntry.details,
      status: auditEntry.status
    });

    // Update color based on status
    if (transaction.deliveryStatus === 'Delivered') {
      transaction.statusColor = STATUS_COLORS.GREEN;
    } else if (transaction.deliveryStatus === 'In-Transit') {
      transaction.statusColor = STATUS_COLORS.AMBER;
    } else if (transaction.deliveryStatus === 'Returned') {
      transaction.statusColor = STATUS_COLORS.RED;
    }

    await transaction.save();
    return transaction;
  } catch (error) {
    console.error('Error adding transaction audit:', error);
    throw error;
  }
};

/**
 * Get comprehensive audit trail for owner dashboard
 * @param {Object} filters - Filter options (date range, type, etc.)
 * @returns {Promise<Array>} - Array of audit events
 */
const getAuditTrail = async (filters = {}) => {
  try {
    const {
      startDate = new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
      endDate = new Date(),
      type = 'all', // 'stock', 'prescription', 'delivery', 'all'
      limit = 100
    } = filters;

    const auditEvents = [];

    // Get stock inward activities
    if (type === 'stock' || type === 'all') {
      const stockInwards = await StockInward.find({
        createdAt: { $gte: startDate, $lte: endDate }
      })
        .populate('staffId', 'name role')
        .populate('approvedBy', 'name role')
        .sort({ createdAt: -1 })
        .limit(limit);

      stockInwards.forEach(stock => {
        // Stock received event
        auditEvents.push({
          timestamp: stock.createdAt,
          type: 'STOCK_RECEIVED',
          action: `MR ${stock.mrName} delivered ${stock.items.length} item(s)`,
          performedBy: stock.mrName,
          performedByRole: 'Medical Representative',
          details: `Invoice: ${stock.invoiceNumber}, Total: ₹${stock.totalAmount}`,
          status: 'amber',
          icon: 'Package',
          relatedId: stock._id
        });

        // Stock scanned/added event
        if (stock.staffId) {
          auditEvents.push({
            timestamp: stock.createdAt,
            type: 'STOCK_SCANNED',
            action: `Store Keeper scanned and added to stock`,
            performedBy: stock.staffId.name,
            performedByRole: stock.staffId.role,
            details: `${stock.items.length} items added to inventory`,
            status: 'amber',
            icon: 'Scan',
            relatedId: stock._id
          });
        }

        // Stock approved event
        if (stock.status === 'Approved' && stock.approvedBy) {
          auditEvents.push({
            timestamp: stock.approvedAt,
            type: 'STOCK_APPROVED',
            action: `Stock verified and approved`,
            performedBy: stock.approvedBy.name,
            performedByRole: stock.approvedBy.role,
            details: `Invoice ${stock.invoiceNumber} approved`,
            status: 'green',
            icon: 'CheckCircle',
            relatedId: stock._id
          });
        }
      });
    }

    // Get prescription activities
    if (type === 'prescription' || type === 'all') {
      const prescriptions = await Prescription.find({
        createdAt: { $gte: startDate, $lte: endDate }
      })
        .populate('patientId', 'uhid name')
        .populate('doctorId', 'name')
        .sort({ createdAt: -1 })
        .limit(limit);

      prescriptions.forEach(prescription => {
        auditEvents.push({
          timestamp: prescription.createdAt,
          type: 'PRESCRIPTION_CREATED',
          action: `Dr. ${prescription.doctorId.name} prescribed ${prescription.medicines.length} medicine(s)`,
          performedBy: prescription.doctorId.name,
          performedByRole: 'Doctor',
          details: `Patient: ${prescription.patientId.name} (${prescription.patientId.uhid})`,
          status: 'amber',
          icon: 'FileText',
          relatedId: prescription._id
        });
      });
    }

    // Get delivery transactions
    if (type === 'delivery' || type === 'all') {
      const transactions = await Transaction.find({
        timestamp: { $gte: startDate, $lte: endDate }
      })
        .populate('patientId', 'uhid name bedNumber ward')
        .populate('medicineId', 'name')
        .populate('wardBoyId', 'name')
        .populate('nurseId', 'name')
        .sort({ timestamp: -1 })
        .limit(limit);

      transactions.forEach(transaction => {
        // Medicine collected event
        auditEvents.push({
          timestamp: transaction.timestamp,
          type: 'MEDICINE_COLLECTED',
          action: `Ward Boy ${transaction.wardBoyId.name} collected medicine`,
          performedBy: transaction.wardBoyId.name,
          performedByRole: 'WardBoy',
          details: `${transaction.medicineId.name} (${transaction.quantity} units) for Patient ${transaction.patientId.uhid}`,
          status: 'amber',
          icon: 'User',
          relatedId: transaction._id
        });

        // OTP sent event
        auditEvents.push({
          timestamp: transaction.timestamp,
          type: 'OTP_GENERATED',
          action: `OTP sent to Ward Boy`,
          performedBy: 'System',
          performedByRole: 'System',
          details: `OTP: ${transaction.otp.code} (expires in 15 min)`,
          status: 'amber',
          icon: 'Shield',
          relatedId: transaction._id
        });

        // Delivery verified event
        if (transaction.deliveryStatus === 'Delivered' && transaction.deliveredAt) {
          auditEvents.push({
            timestamp: transaction.deliveredAt,
            type: 'DELIVERY_VERIFIED',
            action: `Nurse ${transaction.nurseId.name} verified receipt`,
            performedBy: transaction.nurseId.name,
            performedByRole: 'Nurse',
            details: `Delivered to ${transaction.patientId.name} at Bed ${transaction.patientId.bedNumber}, Ward ${transaction.patientId.ward}`,
            status: 'green',
            icon: 'CheckCircle2',
            relatedId: transaction._id
          });
        }

        // Medicine returned event
        if (transaction.deliveryStatus === 'Returned' && transaction.returnedAt) {
          auditEvents.push({
            timestamp: transaction.returnedAt,
            type: 'MEDICINE_RETURNED',
            action: `Medicine returned to pharmacy`,
            performedBy: transaction.wardBoyId.name,
            performedByRole: 'WardBoy',
            details: `${transaction.medicineId.name} returned - ${transaction.returnReason || 'No reason provided'}`,
            status: 'red',
            icon: 'XCircle',
            relatedId: transaction._id
          });
        }
      });
    }

    // Sort all events by timestamp (newest first)
    auditEvents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return auditEvents.slice(0, limit);
  } catch (error) {
    console.error('Error getting audit trail:', error);
    throw error;
  }
};

/**
 * Get audit statistics for dashboard
 */
const getAuditStats = async (timeRange = '24h') => {
  try {
    let startDate;
    switch (timeRange) {
      case '1h':
        startDate = new Date(Date.now() - 60 * 60 * 1000);
        break;
      case '24h':
        startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    }

    const [stockCount, prescriptionCount, deliveredCount, pendingCount] = await Promise.all([
      StockInward.countDocuments({ createdAt: { $gte: startDate } }),
      Prescription.countDocuments({ createdAt: { $gte: startDate } }),
      Transaction.countDocuments({
        timestamp: { $gte: startDate },
        deliveryStatus: 'Delivered'
      }),
      Transaction.countDocuments({
        timestamp: { $gte: startDate },
        deliveryStatus: 'In-Transit'
      })
    ]);

    return {
      stockReceived: stockCount,
      prescriptionsCreated: prescriptionCount,
      deliveriesCompleted: deliveredCount,
      deliveriesPending: pendingCount,
      totalActivities: stockCount + prescriptionCount + deliveredCount + pendingCount
    };
  } catch (error) {
    console.error('Error getting audit stats:', error);
    throw error;
  }
};

module.exports = {
  STATUS_COLORS,
  addTransactionAudit,
  getAuditTrail,
  getAuditStats
};
