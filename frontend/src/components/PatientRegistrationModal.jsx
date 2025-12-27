import React, { useState } from 'react';
import Modal from './Modal';
import { toast } from 'react-hot-toast';
import { AlertCircle, CheckCircle, User, Calendar, Activity, Download, Printer, X } from 'lucide-react';
import api, { tokenUtils } from '../utils/api';

const PatientRegistrationModal = ({ isOpen, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [existingPatient, setExistingPatient] = useState(null);
  const [newPatient, setNewPatient] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    mobileNumber: '',
    alternateMobile: '',
    email: '',
    address: {
      street: '',
      city: '',
      state: '',
      pincode: ''
    },
    emergencyContact: {
      name: '',
      relation: '',
      mobile: ''
    },
    allergies: '',
    chronicDiseases: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const validateForm = () => {
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      toast.error('First name and last name are required');
      return false;
    }
    if (!formData.dateOfBirth) {
      toast.error('Date of birth is required');
      return false;
    }
    if (!formData.gender) {
      toast.error('Gender is required');
      return false;
    }
    if (!formData.mobileNumber || formData.mobileNumber.length !== 10) {
      toast.error('Valid 10-digit mobile number is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check user role before submitting
    const currentUser = tokenUtils.getUser();
    if (!currentUser || currentUser.role !== 'staff') {
      toast.error('Access Denied: Only staff members can register patients');
      return;
    }
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      const allergiesArray = formData.allergies
        ? formData.allergies.split(',').map(a => a.trim()).filter(a => a)
        : [];
      
      const chronicDiseasesArray = formData.chronicDiseases
        ? formData.chronicDiseases.split(',').map(d => d.trim()).filter(d => d)
        : [];
      
      const payload = {
        ...formData,
        allergies: allergiesArray,
        chronicDiseases: chronicDiseasesArray
      };
      
      const response = await api.post('/staff/patients', payload);
      
      // ============================================
      // HANDLE EXISTING PATIENT (DUPLICATE FOUND)
      // ============================================
      if (response.isDuplicate && response.action === 'REUSE_EXISTING') {
        setExistingPatient(response.patient);
        // Don't show toast here - the existing patient card will be displayed
        // Don't close modal - show existing patient details
        return;
      }
      
      // ============================================
      // HANDLE NEW PATIENT - Show Success Screen
      // ============================================
      setNewPatient(response.patient);
      toast.success('New patient registered successfully!', { duration: 5000 });
      
      // Don't close modal - show success screen with patient details
      return;
      
    } catch (error) {
      console.error('Registration error:', error);
      const message = error.response?.data?.message || 'Failed to register patient';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handlePrintPatientCard = () => {
    if (!newPatient) return;
    
    // Create printable content
    const printWindow = window.open('', '_blank');
    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Patient Registration Card - ${newPatient.patientId}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          @page {
            size: A4;
            margin: 15mm 15mm 15mm 15mm;
          }
          body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            color: #333;
          }
          .print-container {
            padding: 20px;
          }
          .header {
            text-align: center;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 12px;
            margin-bottom: 15px;
          }
          .header h1 {
            color: #2563eb;
            margin: 0;
            font-size: 22px;
            font-weight: 700;
          }
          .header p {
            color: #666;
            margin: 3px 0;
            font-size: 12px;
          }
          .patient-card {
            border: 2px solid #e5e7eb;
            border-radius: 6px;
            padding: 15px;
            background: #f9fafb;
          }
          .patient-id {
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            color: white;
            padding: 10px 15px;
            border-radius: 6px;
            text-align: center;
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 15px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .section {
            margin-bottom: 15px;
            break-inside: avoid;
          }
          .section-title {
            font-weight: bold;
            color: #374151;
            font-size: 13px;
            text-transform: uppercase;
            margin-bottom: 8px;
            padding-bottom: 4px;
            border-bottom: 2px solid #e5e7eb;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }
          .info-item {
            display: flex;
            flex-direction: column;
          }
          .info-label {
            font-size: 10px;
            color: #6b7280;
            text-transform: uppercase;
            margin-bottom: 2px;
            font-weight: 600;
            letter-spacing: 0.5px;
          }
          .info-value {
            font-size: 13px;
            color: #111827;
            font-weight: 500;
          }
          .alert-box {
            background: #fef3c7;
            border: 2px solid #f59e0b;
            padding: 10px;
            margin-top: 15px;
            border-radius: 6px;
            break-inside: avoid;
          }
          .alert-title {
            font-weight: bold;
            color: #92400e;
            font-size: 12px;
            margin-bottom: 5px;
          }
          .alert-content {
            color: #78350f;
            font-size: 11px;
          }
          .footer {
            margin-top: 20px;
            padding-top: 12px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
            color: #6b7280;
            font-size: 10px;
          }
          .barcode {
            text-align: center;
            margin: 15px 0;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            letter-spacing: 2px;
          }
          @media print {
            body { 
              padding: 0;
              margin: 0;
            }
            .print-container {
              padding: 0;
            }
            .section {
              page-break-inside: avoid;
            }
            .alert-box {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="print-container">
        <div class="header">
          <h1>🏥 IHPMS - Patient Registration Card</h1>
          <p>Integrated Hospital & Pharmacy Management System</p>
          <p>Registration Date: ${new Date().toLocaleDateString('en-IN', { 
            day: '2-digit', 
            month: 'long', 
            year: 'numeric' 
          })}</p>
        </div>

        <div class="patient-card">
          <div class="patient-id">
            Patient ID: ${newPatient.patientId}
          </div>

          <div class="barcode">
            UHID: ${newPatient.UHID || newPatient.patientId}
          </div>

          <div class="section">
            <div class="section-title">Personal Information</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Full Name</div>
                <div class="info-value">${newPatient.fullName}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Date of Birth</div>
                <div class="info-value">${new Date(newPatient.dateOfBirth).toLocaleDateString('en-IN')}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Age</div>
                <div class="info-value">${newPatient.age} years</div>
              </div>
              <div class="info-item">
                <div class="info-label">Gender</div>
                <div class="info-value">${newPatient.gender}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Blood Group</div>
                <div class="info-value">${newPatient.bloodGroup || 'Not Specified'}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Contact Information</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Mobile Number</div>
                <div class="info-value">${newPatient.mobileNumber}</div>
              </div>
              ${newPatient.alternateMobile ? `
              <div class="info-item">
                <div class="info-label">Alternate Mobile</div>
                <div class="info-value">${newPatient.alternateMobile}</div>
              </div>
              ` : ''}
              ${newPatient.email ? `
              <div class="info-item">
                <div class="info-label">Email</div>
                <div class="info-value">${newPatient.email}</div>
              </div>
              ` : ''}
            </div>
          </div>

          ${newPatient.address && (newPatient.address.street || newPatient.address.city) ? `
          <div class="section">
            <div class="section-title">Address</div>
            <div class="info-item">
              <div class="info-value">
                ${[newPatient.address.street, newPatient.address.city, newPatient.address.state, newPatient.address.pincode]
                  .filter(Boolean).join(', ')}
              </div>
            </div>
          </div>
          ` : ''}

          ${newPatient.emergencyContact && newPatient.emergencyContact.name ? `
          <div class="section">
            <div class="section-title">Emergency Contact</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Name</div>
                <div class="info-value">${newPatient.emergencyContact.name}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Relation</div>
                <div class="info-value">${newPatient.emergencyContact.relation || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Mobile</div>
                <div class="info-value">${newPatient.emergencyContact.mobile}</div>
              </div>
            </div>
          </div>
          ` : ''}

          ${newPatient.allergies?.length > 0 || newPatient.chronicDiseases?.length > 0 ? `
          <div class="alert-box">
            <div class="alert-title">⚠️ Medical Alerts</div>
            <div class="alert-content">
              ${newPatient.allergies?.length > 0 ? `<strong>Allergies:</strong> ${newPatient.allergies.join(', ')}<br>` : ''}
              ${newPatient.chronicDiseases?.length > 0 ? `<strong>Chronic Diseases:</strong> ${newPatient.chronicDiseases.join(', ')}` : ''}
            </div>
          </div>
          ` : ''}
        </div>

        <div class="footer">
          <p><strong>Important:</strong> Please carry this Patient ID for all future visits</p>
          <p>For appointments and queries: Contact Hospital Reception</p>
          <p>© ${new Date().getFullYear()} IHPMS. All rights reserved.</p>
        </div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 250);
          };
        </script>
      </body>
      </html>
    `;
    
    printWindow.document.write(content);
    printWindow.document.close();
  };

  const handleDownloadPatientCard = () => {
    if (!newPatient) return;
    
    // Create downloadable text file with patient details
    const content = `
╔════════════════════════════════════════════════════════════╗
║          PATIENT REGISTRATION CONFIRMATION                 ║
║                    IHPMS                                   ║
╚════════════════════════════════════════════════════════════╝

Registration Date: ${new Date().toLocaleDateString('en-IN', { 
  day: '2-digit', 
  month: 'long', 
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})}

═══════════════════════════════════════════════════════════════

PATIENT ID: ${newPatient.patientId}
UHID: ${newPatient.UHID || newPatient.patientId}
Barcode: ${newPatient.barcode || newPatient.patientId}

═══════════════════════════════════════════════════════════════

PERSONAL INFORMATION:
────────────────────────────────────────────────────────────
Name: ${newPatient.fullName}
Date of Birth: ${new Date(newPatient.dateOfBirth).toLocaleDateString('en-IN')}
Age: ${newPatient.age} years
Gender: ${newPatient.gender}
Blood Group: ${newPatient.bloodGroup || 'Not Specified'}

CONTACT INFORMATION:
────────────────────────────────────────────────────────────
Mobile: ${newPatient.mobileNumber}
${newPatient.alternateMobile ? `Alternate Mobile: ${newPatient.alternateMobile}` : ''}
${newPatient.email ? `Email: ${newPatient.email}` : ''}

${newPatient.address && (newPatient.address.street || newPatient.address.city) ? `
ADDRESS:
────────────────────────────────────────────────────────────
${[newPatient.address.street, newPatient.address.city, newPatient.address.state, newPatient.address.pincode]
  .filter(Boolean).join(', ')}
` : ''}

${newPatient.emergencyContact && newPatient.emergencyContact.name ? `
EMERGENCY CONTACT:
────────────────────────────────────────────────────────────
Name: ${newPatient.emergencyContact.name}
Relation: ${newPatient.emergencyContact.relation || 'N/A'}
Mobile: ${newPatient.emergencyContact.mobile}
` : ''}

${newPatient.allergies?.length > 0 || newPatient.chronicDiseases?.length > 0 ? `
⚠️ MEDICAL ALERTS:
────────────────────────────────────────────────────────────
${newPatient.allergies?.length > 0 ? `Allergies: ${newPatient.allergies.join(', ')}` : ''}
${newPatient.chronicDiseases?.length > 0 ? `Chronic Diseases: ${newPatient.chronicDiseases.join(', ')}` : ''}
` : ''}

═══════════════════════════════════════════════════════════════

IMPORTANT NOTES:
• Please carry this Patient ID for all future visits
• Keep your contact information updated
• Inform staff of any changes in medical history

For appointments and queries, contact Hospital Reception

═══════════════════════════════════════════════════════════════
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Patient_${newPatient.patientId}_Registration.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('Patient details downloaded successfully!');
  };

  const handleCloseSuccessScreen = () => {
    if (newPatient && onSuccess) {
      onSuccess(newPatient);
    }
    onClose();
    resetForm();
    setNewPatient(null);
  };

  const handleUseExistingPatient = () => {
    if (existingPatient && onSuccess) {
      onSuccess(existingPatient);
    }
    onClose();
    resetForm();
    setExistingPatient(null);
  };

  const handleCreateNewAnyway = () => {
    setExistingPatient(null);
    toast.info('Please modify patient details to create a new record');
  };

  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      bloodGroup: '',
      mobileNumber: '',
      alternateMobile: '',
      email: '',
      address: {
        street: '',
        city: '',
        state: '',
        pincode: ''
      },
      emergencyContact: {
        name: '',
        relation: '',
        mobile: ''
      },
      allergies: '',
      chronicDiseases: ''
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Register New Patient" size="large">
      {/* ============================================ */}
      {/* NEW PATIENT SUCCESS SCREEN */}
      {/* ============================================ */}
      {newPatient && !existingPatient && (
        <div className="space-y-4">
          {/* Success Banner */}
          <div className="bg-green-50 border-l-4 border-green-500 p-5 rounded-lg">
            <div className="flex items-start">
              <CheckCircle className="text-green-600 mr-3 flex-shrink-0" size={32} />
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-green-900 mb-2">
                  ✅ Patient Registered Successfully!
                </h3>
                <p className="text-sm text-green-800 mb-2">
                  New patient record has been created and stored in the database.
                </p>
                <div className="bg-white rounded-lg p-3 mt-3 border border-green-200">
                  <div className="text-xs text-green-700 mb-1">Patient ID Generated</div>
                  <div className="text-2xl font-bold text-green-900 tracking-wide">
                    {newPatient.patientId}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Patient Details Card */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b-2 border-blue-200 pb-4">
              <div>
                <h4 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <User className="text-blue-600" size={28} />
                  {newPatient.fullName}
                </h4>
                <p className="text-sm text-gray-600 mt-1">
                  {newPatient.age} years • {newPatient.gender} • {newPatient.bloodGroup || 'Blood Group Not Specified'}
                </p>
              </div>
              <div className="text-right bg-white rounded-lg p-3 shadow-sm">
                <div className="text-xs text-gray-500 uppercase">UHID</div>
                <div className="text-sm font-bold text-gray-900">{newPatient.UHID || newPatient.patientId}</div>
              </div>
            </div>

            {/* Personal Info Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-lg p-3 shadow-sm">
                <div className="text-xs text-gray-500 uppercase mb-1">Date of Birth</div>
                <div className="text-sm font-semibold text-gray-900">
                  {new Date(newPatient.dateOfBirth).toLocaleDateString('en-IN', { 
                    day: '2-digit', 
                    month: 'long', 
                    year: 'numeric' 
                  })}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 shadow-sm">
                <div className="text-xs text-gray-500 uppercase mb-1">Mobile Number</div>
                <div className="text-sm font-semibold text-gray-900">{newPatient.mobileNumber}</div>
              </div>
              {newPatient.email && (
                <div className="bg-white rounded-lg p-3 shadow-sm col-span-2">
                  <div className="text-xs text-gray-500 uppercase mb-1">Email Address</div>
                  <div className="text-sm font-semibold text-gray-900">{newPatient.email}</div>
                </div>
              )}
            </div>

            {/* Address */}
            {newPatient.address && (newPatient.address.street || newPatient.address.city) && (
              <div className="bg-white rounded-lg p-3 shadow-sm">
                <div className="text-xs text-gray-500 uppercase mb-1">Address</div>
                <div className="text-sm font-semibold text-gray-900">
                  {[newPatient.address.street, newPatient.address.city, newPatient.address.state, newPatient.address.pincode]
                    .filter(Boolean).join(', ')}
                </div>
              </div>
            )}

            {/* Emergency Contact */}
            {newPatient.emergencyContact && newPatient.emergencyContact.name && (
              <div className="bg-white rounded-lg p-3 shadow-sm">
                <div className="text-xs text-gray-500 uppercase mb-2">Emergency Contact</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-gray-500">Name</div>
                    <div className="text-sm font-semibold text-gray-900">{newPatient.emergencyContact.name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Relation</div>
                    <div className="text-sm font-semibold text-gray-900">
                      {newPatient.emergencyContact.relation || 'N/A'}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-gray-500">Mobile</div>
                    <div className="text-sm font-semibold text-gray-900">{newPatient.emergencyContact.mobile}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Medical Alerts */}
            {(newPatient.allergies?.length > 0 || newPatient.chronicDiseases?.length > 0) && (
              <div className="bg-amber-50 border-l-4 border-amber-500 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                  <div className="text-sm">
                    <div className="font-bold text-amber-900 mb-1">⚠️ Medical Alerts</div>
                    {newPatient.allergies?.length > 0 && (
                      <div className="mb-1">
                        <span className="font-semibold text-amber-900">Allergies: </span>
                        <span className="text-amber-800">{newPatient.allergies.join(', ')}</span>
                      </div>
                    )}
                    {newPatient.chronicDiseases?.length > 0 && (
                      <div>
                        <span className="font-semibold text-amber-900">Chronic Diseases: </span>
                        <span className="text-amber-800">{newPatient.chronicDiseases.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t-2">
            <button
              type="button"
              onClick={() => {
                handleDownloadPatientCard();
                // Auto-close after download
                setTimeout(() => handleCloseSuccessScreen(), 1500);
              }}
              className="flex-1 px-5 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center gap-2"
            >
              <Download size={20} />
              Download Patient Details
            </button>
            <button
              type="button"
              onClick={() => {
                handlePrintPatientCard();
                // Auto-close after print dialog
                setTimeout(() => handleCloseSuccessScreen(), 1500);
              }}
              className="flex-1 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center gap-2"
            >
              <Printer size={20} />
              Print Patient Card
            </button>
            <button
              type="button"
              onClick={handleCloseSuccessScreen}
              className="px-5 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold flex items-center justify-center gap-2"
            >
              <X size={20} />
              Close
            </button>
          </div>

          {/* Information Note */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900">
            <p className="font-semibold mb-2">📌 Important Instructions:</p>
            <ul className="list-disc list-inside space-y-1 text-blue-800">
              <li>Please save or print the patient card for future reference</li>
              <li>Patient ID is required for all future visits and admissions</li>
              <li>Keep emergency contact information updated</li>
              <li>Inform staff of any changes in medical history</li>
            </ul>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* EXISTING PATIENT FOUND - Show Details */}
      {/* ============================================ */}
      {existingPatient && !newPatient && (
        <div className="space-y-4 mb-6">
          {/* Success Banner */}
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg">
            <div className="flex items-start">
              <CheckCircle className="text-green-600 mr-3 flex-shrink-0 mt-0.5" size={24} />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-green-900 mb-1">Patient Already Exists</h3>
                <p className="text-sm text-green-800">
                  This patient is already registered in the system. You can reuse the existing record
                  or create a new admission for their next visit.
                </p>
              </div>
            </div>
          </div>

          {/* Patient Details Card */}
          <div className="bg-white border-2 border-blue-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <User className="text-blue-600" size={24} />
                {existingPatient.fullName}
              </h4>
              <div className="text-right">
                <div className="text-xs text-gray-500">Patient ID</div>
                <div className="text-lg font-bold text-blue-600">{existingPatient.patientId}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-gray-500 mb-1">Age / Gender</div>
                <div className="text-sm font-semibold text-gray-900">
                  {existingPatient.age} years / {existingPatient.gender}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Blood Group</div>
                <div className="text-sm font-semibold text-gray-900">
                  {existingPatient.bloodGroup || 'Not Specified'}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Mobile</div>
                <div className="text-sm font-semibold text-gray-900">
                  {existingPatient.mobileNumber}
                </div>
              </div>
            </div>

            {/* Admission History */}
            {existingPatient.admissionHistory && (
              <div className="bg-blue-50 rounded-lg p-4 mt-4">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="text-blue-600" size={18} />
                  <h5 className="font-semibold text-blue-900">Admission History</h5>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-blue-700">Total Visits:</span>
                    <span className="font-bold text-blue-900 ml-2">
                      {existingPatient.admissionHistory.totalAdmissions}
                    </span>
                  </div>
                  {existingPatient.admissionHistory.lastAdmission && (
                    <div>
                      <span className="text-blue-700">Last Visit:</span>
                      <span className="font-bold text-blue-900 ml-2">
                        {new Date(existingPatient.admissionHistory.lastAdmission.date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
                {existingPatient.admissionHistory.lastAdmission && (
                  <div className="mt-2 text-xs text-blue-700">
                    Department: {existingPatient.admissionHistory.lastAdmission.department} • 
                    Status: {existingPatient.admissionHistory.lastAdmission.status}
                  </div>
                )}
              </div>
            )}

            {/* Medical Alerts */}
            {(existingPatient.allergies?.length > 0 || existingPatient.chronicDiseases?.length > 0) && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                  <div className="text-sm">
                    {existingPatient.allergies?.length > 0 && (
                      <div>
                        <span className="font-semibold text-amber-900">Allergies: </span>
                        <span className="text-amber-800">{existingPatient.allergies.join(', ')}</span>
                      </div>
                    )}
                    {existingPatient.chronicDiseases?.length > 0 && (
                      <div className="mt-1">
                        <span className="font-semibold text-amber-900">Chronic Diseases: </span>
                        <span className="text-amber-800">{existingPatient.chronicDiseases.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t">
            <button
              type="button"
              onClick={handleCreateNewAnyway}
              className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Modify Details
            </button>
            <button
              type="button"
              onClick={handleUseExistingPatient}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              Use This Patient Record
            </button>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* REGISTRATION FORM (Hidden when success or existing patient shown) */}
      {/* ============================================ */}
      {!existingPatient && !newPatient && (
        <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Personal Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Date of Birth <span className="text-red-500">*</span>
                <span className="text-gray-500 text-xs ml-2">(YYYY-MM-DD or use date picker)</span>
              </label>
              <input
                type="text"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleInputChange}
                placeholder="YYYY-MM-DD or click to select"
                pattern="\d{4}-\d{2}-\d{2}"
                onFocus={(e) => e.target.type = 'date'}
                onBlur={(e) => {
                  if (!e.target.value) e.target.type = 'text';
                }}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">Blood Group</label>
              <select
                name="bloodGroup"
                value={formData.bloodGroup}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Contact Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                name="mobileNumber"
                value={formData.mobileNumber}
                onChange={handleInputChange}
                pattern="[0-9]{10}"
                maxLength="10"
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Alternate Mobile
              </label>
              <input
                type="tel"
                name="alternateMobile"
                value={formData.alternateMobile}
                onChange={handleInputChange}
                pattern="[0-9]{10}"
                maxLength="10"
                placeholder="Optional"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Optional"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Address */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Address</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1 text-gray-700">Street Address</label>
              <input
                type="text"
                name="address.street"
                value={formData.address.street}
                onChange={handleInputChange}
                placeholder="House no., Street name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">City</label>
              <input
                type="text"
                name="address.city"
                value={formData.address.city}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">State</label>
              <input
                type="text"
                name="address.state"
                value={formData.address.state}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">Pincode</label>
              <input
                type="text"
                name="address.pincode"
                value={formData.address.pincode}
                onChange={handleInputChange}
                pattern="[0-9]{6}"
                maxLength="6"
                placeholder="6-digit pincode"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Emergency Contact</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">Contact Name</label>
              <input
                type="text"
                name="emergencyContact.name"
                value={formData.emergencyContact.name}
                onChange={handleInputChange}
                placeholder="Full name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">Relationship</label>
              <select
                name="emergencyContact.relation"
                value={formData.emergencyContact.relation}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Select</option>
                <option value="Spouse">Spouse</option>
                <option value="Parent">Parent</option>
                <option value="Sibling">Sibling</option>
                <option value="Child">Child</option>
                <option value="Friend">Friend</option>
                <option value="Other">Other</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">Mobile Number</label>
              <input
                type="tel"
                name="emergencyContact.mobile"
                value={formData.emergencyContact.mobile}
                onChange={handleInputChange}
                pattern="[0-9]{10}"
                maxLength="10"
                placeholder="10-digit number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Medical History */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Medical History (Optional)</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Allergies (comma-separated)
              </label>
              <input
                type="text"
                name="allergies"
                value={formData.allergies}
                onChange={handleInputChange}
                placeholder="e.g., Penicillin, Peanuts"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Chronic Diseases (comma-separated)
              </label>
              <input
                type="text"
                name="chronicDiseases"
                value={formData.chronicDiseases}
                onChange={handleInputChange}
                placeholder="e.g., Diabetes, Hypertension"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            disabled={loading}
          >
            {loading ? 'Checking...' : 'Register Patient'}
          </button>
        </div>
      </form>
      )}
    </Modal>
  );
};

export default PatientRegistrationModal;
