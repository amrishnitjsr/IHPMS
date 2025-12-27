/**
 * Central export file for all MongoDB/Mongoose models
 * Integrated Hospital & Pharmacy Management System (IHPMS)
 */

const Patient = require('./Patient');
const Staff = require('./Staff');
const Inventory = require('./Inventory');
const StockInward = require('./StockInward');
const Prescription = require('./Prescription');
const Transaction = require('./Transaction');
const Admission = require('./Admission');
const MedicineTransaction = require('./MedicineTransaction');
const DischargeReport = require('./DischargeReport');

module.exports = {
  Patient,
  Staff,
  Inventory,
  StockInward,
  Prescription,
  Transaction,
  Admission,
  MedicineTransaction,
  DischargeReport
};
