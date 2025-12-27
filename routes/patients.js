const express = require('express');
const router = express.Router();
const {
  createPatient,
  getAllPatients,
  getPatientByUHID,
  updatePatient,
  dischargePatient,
} = require('../controllers/patientController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Search route (must be before :UHID route)
router.get('/search', getAllPatients);

// Get patient admissions - using ObjectId
router.get('/:id/admissions', async (req, res) => {
  try {
    const Admission = require('../models/Admission');
    // Find admissions by patient ObjectId reference
    const admissions = await Admission.find({ patientId: req.params.id })
      .populate('assignedDoctor', 'firstName lastName')
      .sort({ admissionDate: -1 });
    res.json(admissions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router
  .route('/')
  .post(authorize('Doctor', 'Nurse', 'admin'), createPatient)
  .get(getAllPatients);

router.route('/:UHID').get(getPatientByUHID);

router.route('/:id').put(authorize('Doctor', 'Nurse', 'admin'), updatePatient);

router.route('/:id/discharge').put(authorize('Doctor', 'admin'), dischargePatient);

module.exports = router;
