const express = require('express');
const router = express.Router();
const {
  createPrescription,
  getPrescriptionsByPatient,
  getPrescriptionById,
  getPendingPrescriptions,
  deactivatePrescription,
} = require('../controllers/prescriptionController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

router.post('/', authorize('Doctor', 'admin'), createPrescription);

router.get('/pending', authorize('Nurse', 'StoreKeeper', 'admin'), getPendingPrescriptions);

router.get('/patient/:UHID', getPrescriptionsByPatient);

router.get('/:id', getPrescriptionById);

router.put('/:id/deactivate', authorize('Doctor', 'admin'), deactivatePrescription);

module.exports = router;
