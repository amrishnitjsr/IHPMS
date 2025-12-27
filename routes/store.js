const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getDailySales,
  getMonthlySales,
  getDailyStockInward,
  getMonthlyStockInward,
  exportSales,
  exportStockInward,
  issueMedicines,
  getMedicineHistory,
  getAllAdmissions,
  createWalkInPatient,
  getPatientMedicineBills,
  getDailyMedicineRevenue,
  getAllMedicineIssues,
  getMedicineIssueDetail
} = require('../controllers/storeController');

// Sales routes
router.get('/daily-sales', protect, authorize('admin', 'store'), getDailySales);
router.get('/monthly-sales', protect, authorize('admin', 'store'), getMonthlySales);

// Stock inward routes
router.get('/daily-stock-inward', protect, authorize('admin', 'store'), getDailyStockInward);
router.get('/monthly-stock-inward', protect, authorize('admin', 'store'), getMonthlyStockInward);

// Export routes
router.get('/export-sales', protect, authorize('admin', 'store'), exportSales);
router.get('/export-stock-inward', protect, authorize('admin', 'store'), exportStockInward);

// Medicine issue routes
router.post('/issue-medicines', protect, authorize('admin', 'store'), issueMedicines);
router.get('/medicine-history/:admissionId', protect, authorize('admin', 'store'), getMedicineHistory);
router.get('/all-medicine-issues', protect, authorize('admin', 'store'), getAllMedicineIssues);
router.get('/medicine-issue/:issueId', protect, authorize('admin', 'store'), getMedicineIssueDetail);

// Patient medicine bills - for staff dashboard discharge
router.get('/patient-medicine-bills/:patientId', protect, authorize('admin', 'store', 'staff'), getPatientMedicineBills);

// Daily medicine revenue - for admin dashboard
router.get('/daily-medicine-revenue', protect, authorize('admin'), getDailyMedicineRevenue);

// Admissions route for patient search
router.get('/admissions', protect, authorize('admin', 'store'), getAllAdmissions);

// Walk-in patient route
router.post('/walk-in-patient', protect, authorize('admin', 'store'), createWalkInPatient);

module.exports = router;
