import React from 'react';
import { X, Printer, User, Phone, Mail, MapPin, AlertCircle, Calendar, Droplet, UserPlus } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Modal from './Modal';

const PatientDetailsModal = ({ isOpen, onClose, patient, onAdmit }) => {
  if (!patient) return null;

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow pop-ups to print');
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Patient Details - ${patient.patientId || 'N/A'}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          @page {
            size: A4;
            margin: 15mm 15mm 15mm 15mm;
          }
          body { 
            font-family: 'Segoe UI', Arial, sans-serif; 
            padding: 0;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
          }
          .print-container {
            padding: 20px;
          }
          .header { 
            text-align: center; 
            border-bottom: 3px solid #2563eb; 
            padding-bottom: 10px; 
            margin-bottom: 15px; 
          }
          .header h1 { 
            color: #1e40af; 
            font-size: 22px; 
            margin-bottom: 3px; 
          }
          .header p { 
            color: #64748b; 
            font-size: 12px; 
          }
          .patient-id { 
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); 
            color: white; 
            padding: 10px 15px; 
            text-align: center; 
            font-size: 18px; 
            font-weight: bold; 
            border-radius: 6px; 
            margin-bottom: 15px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .section { 
            margin-bottom: 15px; 
            border: 1px solid #e2e8f0; 
            border-radius: 6px; 
            padding: 12px;
            break-inside: avoid;
          }
          .section-title { 
            font-size: 14px; 
            font-weight: bold; 
            color: #1e40af; 
            margin-bottom: 10px; 
            border-bottom: 2px solid #e2e8f0; 
            padding-bottom: 6px; 
          }
          .info-grid { 
            display: grid; 
            grid-template-columns: repeat(2, 1fr); 
            gap: 10px; 
          }
          .info-item { 
            display: flex; 
            flex-direction: column; 
          }
          .info-label { 
            font-size: 10px; 
            color: #64748b; 
            font-weight: 600; 
            margin-bottom: 3px; 
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .info-value { 
            font-size: 13px; 
            color: #1e293b; 
            font-weight: 500; 
          }
          .alert-box { 
            background: #fef3c7; 
            border: 2px solid #fbbf24; 
            border-radius: 6px; 
            padding: 12px; 
            margin-bottom: 15px;
            break-inside: avoid;
          }
          .alert-box .section-title {
            color: #92400e;
            border-color: #fbbf24;
          }
          .footer { 
            text-align: center; 
            margin-top: 20px; 
            padding-top: 12px; 
            border-top: 2px solid #e2e8f0; 
            color: #64748b; 
            font-size: 10px; 
          }
          @media print {
            body { 
              padding: 0;
              margin: 0;
            }
            .print-container {
              padding: 0;
            }
            .no-print { 
              display: none !important; 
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
          <h1>🏥 IHPMS - Integrated Hospital Patient Management System</h1>
          <p>Patient Registration Details - ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        <div class="patient-id">
          Patient ID: ${patient.patientId || 'N/A'}
        </div>

        <div class="section">
          <div class="section-title">👤 Personal Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Full Name</span>
              <span class="info-value">${patient.firstName || ''} ${patient.middleName || ''} ${patient.lastName || ''}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Date of Birth</span>
              <span class="info-value">${patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Age</span>
              <span class="info-value">${patient.dateOfBirth ? Math.floor((new Date() - new Date(patient.dateOfBirth)) / 31557600000) : 'N/A'} years</span>
            </div>
            <div class="info-item">
              <span class="info-label">Gender</span>
              <span class="info-value">${patient.gender || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Blood Group</span>
              <span class="info-value">${patient.bloodGroup || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Status</span>
              <span class="info-value">${patient.status || 'Active'}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">📞 Contact Information</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Mobile Number</span>
              <span class="info-value">${patient.mobileNumber || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Alternate Mobile</span>
              <span class="info-value">${patient.alternateMobile || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Email</span>
              <span class="info-value">${patient.email || 'N/A'}</span>
            </div>
          </div>
        </div>

        ${patient.address && (patient.address.street || patient.address.city) ? `
        <div class="section">
          <div class="section-title">📍 Address Information</div>
          <div class="info-value">
            ${patient.address.street || ''}, ${patient.address.city || ''}, ${patient.address.state || ''} - ${patient.address.pinCode || patient.address.pincode || ''}
          </div>
        </div>
        ` : ''}

        ${patient.emergencyContact && patient.emergencyContact.name ? `
        <div class="section">
          <div class="section-title">🚨 Emergency Contact</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Name</span>
              <span class="info-value">${patient.emergencyContact.name}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Relationship</span>
              <span class="info-value">${patient.emergencyContact.relationship || patient.emergencyContact.relation || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Mobile Number</span>
              <span class="info-value">${patient.emergencyContact.mobileNumber || patient.emergencyContact.mobile || 'N/A'}</span>
            </div>
          </div>
        </div>
        ` : ''}

        ${(patient.allergies && patient.allergies.length > 0) || (patient.chronicDiseases && patient.chronicDiseases.length > 0) ? `
        <div class="alert-box">
          <div class="section-title">⚠️ Medical Alerts</div>
          ${patient.allergies && patient.allergies.length > 0 ? `
          <div class="info-item" style="margin-bottom: 8px;">
            <span class="info-label">Allergies</span>
            <span class="info-value">${patient.allergies.join(', ')}</span>
          </div>
          ` : ''}
          ${patient.chronicDiseases && patient.chronicDiseases.length > 0 ? `
          <div class="info-item">
            <span class="info-label">Chronic Diseases</span>
            <span class="info-value">${patient.chronicDiseases.join(', ')}</span>
          </div>
          ` : ''}
        </div>
        ` : ''}

        <div class="footer">
          <p>This is a computer-generated document. Please keep it safe for future reference.</p>
          <p style="margin-top: 5px;">© ${new Date().getFullYear()} IHPMS - All Rights Reserved</p>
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

    printWindow.document.write(printContent);
    printWindow.document.close();
    toast.success('Print dialog opened');
  };

  const calculateAge = (dob) => {
    if (!dob) return 'N/A';
    const age = Math.floor((new Date() - new Date(dob)) / 31557600000);
    return `${age} years`;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Patient Details">
      <div className="space-y-6">
        {/* Patient ID Banner */}
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg text-center">
          <p className="text-sm font-medium opacity-90">Patient ID</p>
          <p className="text-2xl font-bold">{patient.patientId}</p>
          {patient.UHID && patient.UHID !== patient.patientId && (
            <p className="text-sm opacity-90 mt-1">UHID: {patient.UHID}</p>
          )}
        </div>

        {/* Personal Information */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-5 border border-blue-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <User size={20} className="text-blue-600" />
            Personal Information
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Full Name</p>
              <p className="text-sm text-gray-900 font-medium">
                {patient.firstName} {patient.middleName || ''} {patient.lastName}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Date of Birth</p>
              <p className="text-sm text-gray-900 font-medium flex items-center gap-1">
                <Calendar size={14} className="text-gray-400" />
                {patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Age</p>
              <p className="text-sm text-gray-900 font-medium">{calculateAge(patient.dateOfBirth)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Gender</p>
              <p className="text-sm text-gray-900 font-medium">{patient.gender || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Blood Group</p>
              <p className="text-sm text-gray-900 font-medium flex items-center gap-1">
                <Droplet size={14} className="text-red-500" />
                {patient.bloodGroup || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Status</p>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                patient.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}>
                {patient.status || 'Active'}
              </span>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-lg p-5 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Phone size={20} className="text-green-600" />
            Contact Information
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-semibold mb-1">Mobile Number</p>
              <p className="text-sm text-gray-900 font-medium">{patient.mobileNumber || 'N/A'}</p>
            </div>
            {patient.alternateMobile && (
              <div>
                <p className="text-xs text-gray-500 font-semibold mb-1">Alternate Mobile</p>
                <p className="text-sm text-gray-900 font-medium">{patient.alternateMobile}</p>
              </div>
            )}
            {patient.email && (
              <div className="col-span-2">
                <p className="text-xs text-gray-500 font-semibold mb-1">Email</p>
                <p className="text-sm text-gray-900 font-medium flex items-center gap-1">
                  <Mail size={14} className="text-gray-400" />
                  {patient.email}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Address Information */}
        {patient.address && (patient.address.street || patient.address.city) && (
          <div className="bg-white rounded-lg p-5 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin size={20} className="text-purple-600" />
              Address Information
            </h3>
            <p className="text-sm text-gray-900">
              {patient.address.street && <span>{patient.address.street}<br /></span>}
              {patient.address.city && <span>{patient.address.city}, </span>}
              {patient.address.state && <span>{patient.address.state} </span>}
              {(patient.address.pinCode || patient.address.pincode) && <span>- {patient.address.pinCode || patient.address.pincode}</span>}
            </p>
          </div>
        )}

        {/* Emergency Contact */}
        {patient.emergencyContact && patient.emergencyContact.name && (
          <div className="bg-amber-50 rounded-lg p-5 border border-amber-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <AlertCircle size={20} className="text-amber-600" />
              Emergency Contact
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 font-semibold mb-1">Name</p>
                <p className="text-sm text-gray-900 font-medium">{patient.emergencyContact.name}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold mb-1">Relationship</p>
                <p className="text-sm text-gray-900 font-medium">
                  {patient.emergencyContact.relationship || patient.emergencyContact.relation || 'N/A'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-gray-500 font-semibold mb-1">Mobile Number</p>
                <p className="text-sm text-gray-900 font-medium">
                  {patient.emergencyContact.mobileNumber || patient.emergencyContact.mobile || 'N/A'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Medical Alerts */}
        {((patient.allergies && patient.allergies.length > 0) || (patient.chronicDiseases && patient.chronicDiseases.length > 0)) && (
          <div className="bg-red-50 rounded-lg p-5 border-2 border-red-300">
            <h3 className="text-lg font-semibold text-red-900 mb-4 flex items-center gap-2">
              <AlertCircle size={20} className="text-red-600" />
              Medical Alerts
            </h3>
            {patient.allergies && patient.allergies.length > 0 && (
              <div className="mb-3">
                <p className="text-xs text-red-700 font-semibold mb-1">Allergies</p>
                <p className="text-sm text-red-900 font-medium">{patient.allergies.join(', ')}</p>
              </div>
            )}
            {patient.chronicDiseases && patient.chronicDiseases.length > 0 && (
              <div>
                <p className="text-xs text-red-700 font-semibold mb-1">Chronic Diseases</p>
                <p className="text-sm text-red-900 font-medium">{patient.chronicDiseases.join(', ')}</p>
              </div>
            )}
          </div>
        )}

        {/* Registration Date */}
        {patient.createdAt && (
          <div className="text-center text-sm text-gray-500">
            <p>Registered on: {new Date(patient.createdAt).toLocaleDateString('en-IN', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t-2">
          {onAdmit && (
            <button
              type="button"
              onClick={() => {
                onAdmit(patient);
                onClose();
              }}
              className="flex-1 px-5 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center gap-2"
            >
              <UserPlus size={20} />
              Admit Patient
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <Printer size={20} />
            Print Patient Details
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <X size={20} />
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default PatientDetailsModal;
