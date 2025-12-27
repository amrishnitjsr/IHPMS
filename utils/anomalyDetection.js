/**
 * Anomaly Detection Service
 * Detects suspicious inventory behavior patterns
 */

const Transaction = require('../models/Transaction');
const Staff = require('../models/Staff');
const { sendAdminAlert } = require('./websocket');

/**
 * Check for unverified deliveries beyond threshold time
 * @param {number} thresholdMinutes - Time in minutes (default: 20)
 * @returns {Promise<Array>} - Array of anomalous transactions
 */
const detectUnverifiedDeliveries = async (thresholdMinutes = 20) => {
  try {
    const thresholdTime = new Date(Date.now() - thresholdMinutes * 60 * 1000);

    // Find transactions that are:
    // 1. Medicine has been issued
    // 2. OTP was generated more than threshold minutes ago
    // 3. Not yet verified/delivered
    const anomalousTransactions = await Transaction.find({
      status: { $in: ['Issued', 'InTransit'] },
      'otp.generatedAt': { $lt: thresholdTime },
      'deliveryDetails.deliveredAt': null,
    })
      .populate('wardBoy', 'name phone staffId role')
      .populate('nurse', 'name phone staffId role')
      .populate('patient', 'uhid name bedNumber ward')
      .populate('medicine', 'name barcode batchNumber')
      .lean();

    return anomalousTransactions;
  } catch (error) {
    console.error('Error detecting unverified deliveries:', error);
    throw error;
  }
};

/**
 * Check for repeated anomalies by a specific ward boy
 * @param {string} wardBoyId - Ward Boy's ObjectId
 * @param {number} countThreshold - Number of anomalies to trigger action (default: 3)
 * @returns {Promise<Object>} - Anomaly count and details
 */
const checkWardBoyAnomalyHistory = async (wardBoyId, countThreshold = 3) => {
  try {
    const thresholdTime = new Date(Date.now() - 20 * 60 * 1000);

    // Count unverified transactions for this ward boy
    const unverifiedCount = await Transaction.countDocuments({
      wardBoy: wardBoyId,
      status: { $in: ['Issued', 'InTransit'] },
      'otp.generatedAt': { $lt: thresholdTime },
      'deliveryDetails.deliveredAt': null,
    });

    // Get historical anomaly count (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const historicalAnomalies = await Transaction.find({
      wardBoy: wardBoyId,
      status: { $in: ['Issued', 'InTransit'] },
      'otp.generatedAt': { $lt: thirtyDaysAgo },
      'deliveryDetails.deliveredAt': null,
    })
      .select('patient medicine quantity otp.generatedAt')
      .populate('patient', 'uhid name')
      .populate('medicine', 'name barcode')
      .lean();

    const isCritical = unverifiedCount >= countThreshold;

    return {
      currentUnverified: unverifiedCount,
      historicalCount: historicalAnomalies.length,
      isCritical,
      details: historicalAnomalies,
    };
  } catch (error) {
    console.error('Error checking ward boy anomaly history:', error);
    throw error;
  }
};

/**
 * Suspend a ward boy from further collections
 * @param {string} wardBoyId - Ward Boy's ObjectId
 * @param {string} reason - Reason for suspension
 * @returns {Promise<Object>} - Updated staff record
 */
const suspendWardBoy = async (wardBoyId, reason) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      wardBoyId,
      {
        $set: {
          isActive: false,
          suspensionDetails: {
            suspendedAt: new Date(),
            reason: reason,
            suspendedBy: 'System - Anomaly Detection',
          },
        },
      },
      { new: true }
    ).select('-passwordHash');

    return staff;
  } catch (error) {
    console.error('Error suspending ward boy:', error);
    throw error;
  }
};

/**
 * Process anomaly and take action
 * @param {Object} transaction - Transaction object
 * @returns {Promise<Object>} - Action taken details
 */
const processAnomaly = async (transaction) => {
  try {
    const wardBoyId = transaction.wardBoy._id || transaction.wardBoy;

    // Check ward boy's history
    const history = await checkWardBoyAnomalyHistory(wardBoyId);

    const alertData = {
      type: 'UNVERIFIED_DELIVERY',
      severity: history.isCritical ? 'CRITICAL' : 'WARNING',
      transactionId: transaction._id,
      wardBoy: {
        id: transaction.wardBoy._id,
        name: transaction.wardBoy.name,
        staffId: transaction.wardBoy.staffId,
        phone: transaction.wardBoy.phone,
      },
      patient: {
        uhid: transaction.patient.uhid,
        name: transaction.patient.name,
        ward: transaction.patient.ward,
        bedNumber: transaction.patient.bedNumber,
      },
      medicine: {
        name: transaction.medicine.name,
        barcode: transaction.medicine.barcode,
        quantity: transaction.quantity,
      },
      timeElapsed: Math.floor(
        (Date.now() - new Date(transaction.otp.generatedAt)) / 1000 / 60
      ),
      unverifiedCount: history.currentUnverified,
      historicalCount: history.historicalCount,
      message: `Ward Boy ${transaction.wardBoy.name} (${transaction.wardBoy.staffId}) has an unverified delivery for Patient ${transaction.patient.uhid} since ${Math.floor((Date.now() - new Date(transaction.otp.generatedAt)) / 1000 / 60)} minutes.`,
    };

    // Send WebSocket alert to admin dashboard
    sendAdminAlert(alertData);

    // If critical, suspend the ward boy
    let actionTaken = 'ALERT_SENT';
    if (history.isCritical) {
      await suspendWardBoy(
        wardBoyId,
        `Multiple unverified deliveries detected. ${history.currentUnverified} current unverified transactions exceeding 20-minute threshold.`
      );
      actionTaken = 'WARD_BOY_SUSPENDED';

      // Send critical alert
      sendAdminAlert({
        ...alertData,
        type: 'WARD_BOY_SUSPENDED',
        severity: 'CRITICAL',
        message: `CRITICAL: Ward Boy ${transaction.wardBoy.name} (${transaction.wardBoy.staffId}) has been SUSPENDED due to ${history.currentUnverified} unverified deliveries.`,
      });

      console.log(
        `🚨 CRITICAL: Ward Boy ${transaction.wardBoy.name} suspended due to anomalous behavior`
      );
    }

    // Log the anomaly
    console.log(
      `⚠️  ANOMALY DETECTED: Transaction ${transaction._id} - Ward Boy ${transaction.wardBoy.name} - ${Math.floor((Date.now() - new Date(transaction.otp.generatedAt)) / 1000 / 60)} minutes unverified`
    );

    return {
      success: true,
      action: actionTaken,
      alert: alertData,
      suspended: history.isCritical,
    };
  } catch (error) {
    console.error('Error processing anomaly:', error);
    throw error;
  }
};

/**
 * Main anomaly detection scan
 * Checks all transactions and processes anomalies
 * @returns {Promise<Object>} - Scan results
 */
const runAnomalyDetection = async () => {
  try {
    console.log('🔍 Running anomaly detection scan...');

    const anomalousTransactions = await detectUnverifiedDeliveries(20);

    if (anomalousTransactions.length === 0) {
      console.log('✅ No anomalies detected');
      return {
        success: true,
        anomaliesFound: 0,
        actionsT: [],
      };
    }

    console.log(`⚠️  Found ${anomalousTransactions.length} anomalous transactions`);

    // Process each anomaly
    const actions = [];
    for (const transaction of anomalousTransactions) {
      const result = await processAnomaly(transaction);
      actions.push(result);
    }

    const suspendedCount = actions.filter((a) => a.suspended).length;

    console.log(`📊 Anomaly Detection Complete:
    - Total Anomalies: ${anomalousTransactions.length}
    - Alerts Sent: ${actions.length}
    - Ward Boys Suspended: ${suspendedCount}`);

    return {
      success: true,
      anomaliesFound: anomalousTransactions.length,
      actionsTaken: actions,
      suspendedCount,
    };
  } catch (error) {
    console.error('Error running anomaly detection:', error);
    throw error;
  }
};

/**
 * Get all current alerts/anomalies for admin dashboard
 * @returns {Promise<Array>} - Array of active alerts
 */
const getActiveAlerts = async () => {
  try {
    const thresholdTime = new Date(Date.now() - 20 * 60 * 1000);

    const alerts = await Transaction.find({
      status: { $in: ['Issued', 'InTransit'] },
      'otp.generatedAt': { $lt: thresholdTime },
      'deliveryDetails.deliveredAt': null,
    })
      .populate('wardBoy', 'name phone staffId role isActive')
      .populate('nurse', 'name phone staffId role')
      .populate('patient', 'uhid name bedNumber ward')
      .populate('medicine', 'name barcode batchNumber')
      .sort({ 'otp.generatedAt': 1 }) // Oldest first
      .lean();

    return alerts.map((alert) => ({
      transactionId: alert._id,
      wardBoy: {
        id: alert.wardBoy._id,
        name: alert.wardBoy.name,
        staffId: alert.wardBoy.staffId,
        isActive: alert.wardBoy.isActive,
      },
      patient: {
        uhid: alert.patient.uhid,
        name: alert.patient.name,
        ward: alert.patient.ward,
        bedNumber: alert.patient.bedNumber,
      },
      medicine: {
        name: alert.medicine.name,
        barcode: alert.medicine.barcode,
        quantity: alert.quantity,
      },
      timeElapsed: Math.floor(
        (Date.now() - new Date(alert.otp.generatedAt)) / 1000 / 60
      ),
      severity: Math.floor((Date.now() - new Date(alert.otp.generatedAt)) / 1000 / 60) > 60 ? 'CRITICAL' : 'WARNING',
      generatedAt: alert.otp.generatedAt,
    }));
  } catch (error) {
    console.error('Error getting active alerts:', error);
    throw error;
  }
};

module.exports = {
  detectUnverifiedDeliveries,
  checkWardBoyAnomalyHistory,
  suspendWardBoy,
  processAnomaly,
  runAnomalyDetection,
  getActiveAlerts,
};
