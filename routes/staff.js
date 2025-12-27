const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { logPatientRegistration, logAdmissionCreation } = require('../middleware/auditLogger');
const staffController = require('../controllers/staffController');

// Protect all routes - staff AND store roles can access patient/admission data
router.use(protect);

// Patient routes - allow both staff and store to view
router.post('/patients', authorize('staff'), logPatientRegistration, staffController.registerPatient);
router.get('/patients', authorize('staff', 'store'), staffController.getAllPatients);
router.get('/patients/:id', authorize('staff', 'store'), staffController.getPatientById);

// Admission routes - allow both staff and store to view
router.post('/admissions', authorize('staff'), logAdmissionCreation, staffController.createAdmission);
router.get('/admissions', authorize('staff', 'store'), staffController.getAllAdmissions);
router.get('/admissions/:id', authorize('staff', 'store'), staffController.getAdmissionById);

// Dashboard routes - staff only
router.get('/dashboard/stats', authorize('staff'), staffController.getDashboardStats);
router.get('/dashboard/recent-admissions', authorize('staff'), staffController.getRecentAdmissions);

// Get doctors list - allow both staff and store
router.get('/doctors', authorize('staff', 'store'), staffController.getDoctors);

module.exports = router;
