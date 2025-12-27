const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { logPatientDischarge } = require('../middleware/auditLogger');
const dischargeController = require('../controllers/dischargeController');

// Protect all routes - ONLY staff role can discharge patients
router.use(protect);

// Discharge routes
router.post('/initiate', authorize('staff'), logPatientDischarge, dischargeController.initiateDischarge);
router.get('/report/:id', dischargeController.getDischargeReport);
router.get('/reports', authorize('staff', 'admin'), dischargeController.getAllDischargeReports); // Admin can view all discharge reports
router.get('/report/:id/pdf', dischargeController.generatePDFReport);

module.exports = router;
