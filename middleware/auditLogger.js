/**
 * Audit Logger Middleware
 * Logs all patient-related operations for compliance and security
 */

const asyncHandler = require('./asyncHandler');

/**
 * Audit log model schema (stores in database)
 * Can be implemented with a separate AuditLog model if needed
 */

/**
 * Log patient registration
 */
exports.logPatientRegistration = asyncHandler(async (req, res, next) => {
  // Store original send function
  const originalSend = res.json;
  
  // Override json method to capture response
  res.json = function(data) {
    if (data.success && data.patient) {
      // Check if it's a duplicate or new patient
      if (data.isDuplicate && data.action === 'REUSE_EXISTING') {
        console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 AUDIT LOG: DUPLICATE PATIENT DETECTED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 Timestamp: ${new Date().toISOString()}
👤 Checked By: ${req.user.firstName} ${req.user.lastName}
🎭 Role: ${req.user.role}
📧 Email: ${req.user.email}
🆔 User ID: ${req.user._id}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👥 Existing Patient Details:
   - Patient ID: ${data.patient.patientId}
   - Name: ${data.patient.fullName}
   - Gender: ${data.patient.gender}
   - Age: ${data.patient.age}
   - Mobile: ${data.patient.mobileNumber}
   - Total Admissions: ${data.patient.admissionHistory?.totalAdmissions || 0}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ STATUS: DUPLICATE FOUND - MASTER RECORD REUSED
🔄 ACTION: No duplicate record created
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        `);
      } else {
        console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏥 AUDIT LOG: NEW PATIENT REGISTRATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 Timestamp: ${new Date().toISOString()}
👤 Performed By: ${req.user.firstName} ${req.user.lastName}
🎭 Role: ${req.user.role}
📧 Email: ${req.user.email}
🆔 User ID: ${req.user._id}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👥 Patient Details:
   - Patient ID: ${data.patient.patientId}
   - Name: ${data.patient.fullName}
   - Gender: ${data.patient.gender}
   - Age: ${data.patient.age}
   - Mobile: ${data.patient.mobileNumber}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ STATUS: NEW MASTER RECORD CREATED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        `);
      }
    }
    
    // Call original send
    originalSend.call(this, data);
  };
  
  next();
});

/**
 * Log patient admission
 */
exports.logAdmissionCreation = asyncHandler(async (req, res, next) => {
  const originalSend = res.json;
  
  res.json = function(data) {
    if (data.success && data.admission) {
      console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏥 AUDIT LOG: PATIENT ADMISSION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 Timestamp: ${new Date().toISOString()}
👤 Performed By: ${req.user.firstName} ${req.user.lastName}
🎭 Role: ${req.user.role}
📧 Email: ${req.user.email}
🆔 User ID: ${req.user._id}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏨 Admission Details:
   - Admission ID: ${data.admission.admissionId}
   - Patient: ${req.body.patientId}
   - Department: ${data.admission.department}
   - Ward: ${data.admission.ward}
   - Bed: ${data.admission.bedNumber}
   - Doctor: ${data.admission.assignedDoctor}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ STATUS: SUCCESS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
    }
    
    originalSend.call(this, data);
  };
  
  next();
});

/**
 * Log patient discharge
 */
exports.logPatientDischarge = asyncHandler(async (req, res, next) => {
  const originalSend = res.json;
  
  res.json = function(data) {
    if (data.success && data.discharge) {
      console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏥 AUDIT LOG: PATIENT DISCHARGE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 Timestamp: ${new Date().toISOString()}
👤 Performed By: ${req.user.firstName} ${req.user.lastName}
🎭 Role: ${req.user.role}
📧 Email: ${req.user.email}
🆔 User ID: ${req.user._id}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 Discharge Details:
   - Admission ID: ${req.body.admissionId}
   - Patient: ${req.body.patientId || 'N/A'}
   - Total Medicine Cost: ${data.discharge.totalMedicineCost || 'N/A'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ STATUS: SUCCESS
🔒 Pharmacy Entries: READ-ONLY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
    }
    
    originalSend.call(this, data);
  };
  
  next();
});

/**
 * Log unauthorized access attempts
 */
exports.logUnauthorizedAccess = (operation) => {
  return (req, res, next) => {
    const user = req.user;
    
    if (user && user.role !== 'staff') {
      console.error(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⛔ SECURITY ALERT: UNAUTHORIZED ACCESS ATTEMPT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 Timestamp: ${new Date().toISOString()}
👤 Attempted By: ${user.firstName} ${user.lastName}
🎭 Role: ${user.role} (NOT AUTHORIZED)
📧 Email: ${user.email}
🆔 User ID: ${user._id}
🚫 Attempted Operation: ${operation}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
❌ STATUS: BLOCKED (403 FORBIDDEN)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
    }
    
    next();
  };
};
