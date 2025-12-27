import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { toast } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import api, { tokenUtils } from '../utils/api';

const AdmissionFormModal = ({ isOpen, onClose, onSuccess, preSelectedPatient = null }) => {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(preSelectedPatient);
  const [doctors, setDoctors] = useState([]);
  
  const [formData, setFormData] = useState({
    department: '',
    ward: '',
    bedNumber: '',
    assignedDoctor: '',
    doctorName: '',
    chiefComplaint: '',
    provisionalDiagnosis: '',
    admissionType: 'Emergency'
  });

  useEffect(() => {
    if (isOpen) {
      fetchDoctors();
    }
  }, [isOpen]);

  useEffect(() => {
    if (preSelectedPatient) {
      setSelectedPatient(preSelectedPatient);
    }
  }, [preSelectedPatient]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery && searchQuery.length >= 2) {
        searchPatients(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const fetchDoctors = async () => {
    try {
      const response = await api.get('/staff/doctors');
      setDoctors(response.data.doctors || []);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const searchPatients = async (query) => {
    setSearchLoading(true);
    try {
      const response = await api.get(`/staff/patients?search=${query}&limit=10`);
      setSearchResults(response.data.patients || []);
    } catch (error) {
      console.error('Error searching patients:', error);
      toast.error('Failed to search patients');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePatientSelect = (patient) => {
    setSelectedPatient(patient);
    setSearchQuery('');
    setSearchResults([]);
  };

  const validateForm = () => {
    if (!selectedPatient) {
      toast.error('Please select a patient');
      return false;
    }
    if (!formData.department) {
      toast.error('Department is required');
      return false;
    }
    if (!formData.ward) {
      toast.error('Ward is required');
      return false;
    }
    if (!formData.bedNumber) {
      toast.error('Bed Number is required');
      return false;
    }
    if (!formData.admissionType) {
      toast.error('Admission Type is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent double submission
    if (loading) {
      return;
    }
    
    // Check user role before submitting
    const currentUser = tokenUtils.getUser();
    if (!currentUser || currentUser.role !== 'staff') {
      toast.error('Access Denied: Only staff members can create admissions');
      return;
    }
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      const payload = {
        patientId: selectedPatient._id,
        ...formData
      };
      
      const response = await api.post('/staff/admissions', payload);
      
      // Check for successful response
      if (response && response.success !== false) {
        const admission = response.admission || response;
        
        // Show single success message with admission ID
        toast.success(`Admission created successfully! ID: ${admission.admissionId}`);
        
        // Reset form
        setSelectedPatient(null);
        setFormData({
          department: '',
          ward: '',
          bedNumber: '',
          assignedDoctor: '',
          doctorName: '',
          chiefComplaint: '',
          provisionalDiagnosis: '',
          admissionType: 'Emergency'
        });
        
        // Call success callback to refresh dashboard
        if (onSuccess) {
          onSuccess(admission);
        }
        
        // Close modal after successful submission
        onClose();
      } else {
        // Handle unexpected response format
        throw new Error(response.message || 'Failed to create admission');
      }
    } catch (error) {
      console.error('Admission error:', error);
      
      // Handle different error types
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 400) {
          // Validation error or patient already admitted
          const message = data.message || data.error || 'Invalid admission data';
          
          // Check if it's a validation error with specific field errors
          if (message.includes('validation failed') || message.includes('required')) {
            toast.error('Please fill all required fields');
            
            // Show specific field errors if available
            if (data.errors) {
              Object.values(data.errors).forEach(err => {
                if (err.message) {
                  toast.error(err.message);
                }
              });
            } else {
              // Show the main error message
              toast.error(message);
            }
          } else {
            toast.error(message);
          }
          
          if (data.existingAdmission) {
            toast.error(`Patient already admitted: ${data.existingAdmission.admissionId}`);
          }
        } else if (status === 403) {
          toast.error('Access Denied: You do not have permission to create admissions');
        } else if (status === 404) {
          toast.error('Patient not found');
        } else if (status >= 500) {
          toast.error('Server error. Please try again later.');
        } else {
          toast.error(data.message || 'Failed to create admission');
        }
      } else if (error.request) {
        // Network error
        toast.error('Network error. Please check your connection.');
      } else {
        // Other errors
        toast.error(error.message || 'Failed to create admission');
      }
      
      // Keep modal open on error so user can retry
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Admission" size="large">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Selection */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Patient Selection</h3>
          
          {selectedPatient ? (
            <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-2">{selectedPatient.fullName}</h4>
                  <div className="grid grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-gray-600">Patient ID</p>
                      <p className="font-medium text-blue-600">{selectedPatient.patientId}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Age / Gender</p>
                      <p className="font-medium">{selectedPatient.age || 'N/A'} / {selectedPatient.gender}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Blood Group</p>
                      <p className="font-medium text-red-600">{selectedPatient.bloodGroup || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Mobile</p>
                      <p className="font-medium">{selectedPatient.mobileNumber}</p>
                    </div>
                  </div>
                  
                  {(selectedPatient.allergies?.length > 0 || selectedPatient.chronicDiseases?.length > 0) && (
                    <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded p-2 text-sm">
                      {selectedPatient.allergies?.length > 0 && (
                        <p className="text-yellow-800">
                          <strong>Allergies:</strong> {selectedPatient.allergies.join(', ')}
                        </p>
                      )}
                      {selectedPatient.chronicDiseases?.length > 0 && (
                        <p className="text-yellow-800">
                          <strong>Conditions:</strong> {selectedPatient.chronicDiseases.join(', ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="ml-4 text-gray-400 hover:text-gray-600 text-xl"
                >
                  ×
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Patient ID, Name, or Mobile Number..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {searchLoading && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>
              
              {searchResults.length > 0 && (
                <div className="mt-2 border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
                  {searchResults.map((patient) => (
                    <div
                      key={patient._id}
                      onClick={() => handlePatientSelect(patient)}
                      className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-b-0"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">{patient.fullName}</p>
                          <p className="text-sm text-gray-600">
                            {patient.patientId} • {patient.gender} • {patient.mobileNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {searchQuery && !searchLoading && searchResults.length === 0 && (
                <div className="mt-2 text-center py-4 text-gray-500">
                  No patients found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Admission Details */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Admission Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Department <span className="text-red-500">*</span>
              </label>
              <select
                name="department"
                value={formData.department}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                <option value="">Select Department</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="General Medicine">General Medicine</option>
                <option value="Surgery">Surgery</option>
                <option value="ICU">ICU</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Admission Type <span className="text-red-500">*</span>
              </label>
              <select
                name="admissionType"
                value={formData.admissionType}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                <option value="Emergency">Emergency</option>
                <option value="Planned">Planned</option>
                <option value="OPD-Referred">OPD Referred</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Ward <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="ward"
                value={formData.ward}
                onChange={handleInputChange}
                placeholder="e.g., Ward A"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Bed Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="bedNumber"
                value={formData.bedNumber}
                onChange={handleInputChange}
                placeholder="e.g., A-101"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Assigned Doctor <span className="text-gray-400 text-xs">(Optional)</span>
              </label>
              <input
                type="text"
                name="doctorName"
                value={formData.doctorName}
                onChange={handleInputChange}
                list="doctors-list"
                placeholder="Enter doctor name or select from dropdown"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <datalist id="doctors-list">
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor.name}>
                    {doctor.email}
                  </option>
                ))}
              </datalist>
              <p className="text-xs text-gray-500 mt-1">
                Select from registered doctors or enter manually
              </p>
            </div>
          </div>
        </div>

        {/* Clinical Details */}
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-900">Clinical Details</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Chief Complaint <span className="text-gray-400 text-xs">(Optional)</span>
              </label>
              <textarea
                name="chiefComplaint"
                value={formData.chiefComplaint}
                onChange={handleInputChange}
                rows="3"
                placeholder="Main symptoms and complaints..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Provisional Diagnosis <span className="text-gray-400 text-xs">(Optional)</span>
              </label>
              <textarea
                name="provisionalDiagnosis"
                value={formData.provisionalDiagnosis}
                onChange={handleInputChange}
                rows="3"
                placeholder="Initial diagnosis..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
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
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            disabled={loading || !selectedPatient}
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            {loading ? 'Creating Admission...' : 'Create Admission'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AdmissionFormModal;
