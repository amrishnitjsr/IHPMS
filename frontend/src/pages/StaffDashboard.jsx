import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  UserPlus,
  ClipboardList,
  FileText,
  Search,
  Calendar,
  TrendingUp,
  Bed,
  Activity,
  UserCheck,
  AlertCircle,
  FileCheck,
  Printer
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast, Toaster } from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import PatientRegistrationModal from '../components/PatientRegistrationModal';
import PatientDetailsModal from '../components/PatientDetailsModal';
import AdmissionFormModal from '../components/AdmissionFormModal';
import DischargeModal from '../components/DischargeModal';
import api, { tokenUtils } from '../utils/api';

const StaffDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [stats, setStats] = useState({
    activeAdmissions: 0,
    todayAdmissions: 0,
    todayDischarges: 0,
    pendingDischarges: 0,
    totalPatients: 0
  });
  const [recentAdmissions, setRecentAdmissions] = useState([]);
  const [recentPatients, setRecentPatients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [admittedPatientsSearch, setAdmittedPatientsSearch] = useState('');
  
  // Modal states
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [showPatientDetailsModal, setShowPatientDetailsModal] = useState(false);
  const [showDischargeModal, setShowDischargeModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [preSelectedPatientForAdmission, setPreSelectedPatientForAdmission] = useState(null);

  // Filter admitted patients based on search query
  const filteredAdmittedPatients = useMemo(() => {
    if (!admittedPatientsSearch.trim()) {
      return recentAdmissions;
    }

    const searchLower = admittedPatientsSearch.toLowerCase().trim();
    return recentAdmissions.filter(admission => {
      const patientName = admission.patientId?.fullName?.toLowerCase() || '';
      const patientId = admission.patientId?.patientId?.toLowerCase() || '';
      
      return patientName.includes(searchLower) || patientId.includes(searchLower);
    });
  }, [recentAdmissions, admittedPatientsSearch]);

  useEffect(() => {
    // Get current user and check role
    const user = tokenUtils.getUser();
    setCurrentUser(user);
    
    // Check if user is staff
    if (user && user.role !== 'staff') {
      toast.error('Access Denied: Only staff members can access this page');
      // Don't redirect, just show message - admin may still want to view stats
    }
    
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch dashboard stats
      const statsResponse = await api.get('/staff/dashboard/stats');
      
      // ============================================
      // SUCCESS: Handle valid response (even if zeros)
      // Note: axios interceptor already unwraps response.data
      // ============================================
      if (statsResponse && statsResponse.stats) {
        setStats({
          activeAdmissions: statsResponse.stats.activeAdmissions || 0,
          todayAdmissions: statsResponse.stats.todayAdmissions || 0,
          todayDischarges: statsResponse.stats.todayDischarges || 0,
          pendingDischarges: statsResponse.stats.pendingDischarges || 0,
          totalPatients: statsResponse.stats.totalPatients || 0
        });
      }
      
      // Fetch recent admissions
      const admissionsResponse = await api.get('/staff/dashboard/recent-admissions');
      
      // ============================================
      // SUCCESS: Handle valid response (even if empty array)
      // Note: axios interceptor already unwraps response.data
      // So admissionsResponse is directly the data object
      // ============================================
      if (admissionsResponse && admissionsResponse.recentAdmissions) {
        // Filter to ensure ONLY Active admissions (additional safety check)
        const activeOnly = admissionsResponse.recentAdmissions.filter(admission => 
          admission.status === 'Active'
        );
        setRecentAdmissions(activeOnly);
      }
      
      // Fetch all patients
      const patientsResponse = await api.get('/staff/patients?limit=1000');
      if (patientsResponse && patientsResponse.patients) {
        setRecentPatients(patientsResponse.patients || []);
      }
      
    } catch (error) {
      // ============================================
      // ONLY SHOW ERROR FOR ACTUAL FAILURES
      // ============================================
      console.error('Error fetching dashboard data:', error);
      
      // Check if it's an actual API error (not just empty data)
      if (error.response) {
        // API responded with error status (4xx, 5xx)
        const status = error.response.status;
        if (status === 403) {
          toast.error('Access Denied: You do not have permission to view this data');
        } else if (status === 401) {
          toast.error('Session expired. Please login again.');
        } else if (status >= 500) {
          toast.error('Server error. Please try again later.');
        } else {
          toast.error(`Failed to load dashboard data (${status})`);
        }
      } else if (error.request) {
        // Request made but no response (network error)
        toast.error('Network error. Please check your connection.');
      } else {
        // Something else went wrong
        toast.error('Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/staff/patients?search=${searchQuery}`);
    }
  };

  const handlePatientRegistrationSuccess = (patient) => {
    // Don't show toast here - it's already shown in the modal
    // Just refresh the dashboard data
    fetchDashboardData();
  };

  const handleAdmissionSuccess = (admission) => {
    // Only refresh dashboard - toast already shown in modal
    fetchDashboardData();
  };

  const handleDischargeSuccess = (dischargeReport) => {
    // Immediately remove the discharged patient from the admitted list
    if (dischargeReport && dischargeReport.admission) {
      setRecentAdmissions(prev => 
        prev.filter(admission => admission._id !== dischargeReport.admission)
      );
    }
    
    // Refresh dashboard data to update stats and discharged patients list
    fetchDashboardData();
  };

  const handleViewPatient = (patient) => {
    setSelectedPatient(patient);
    setShowPatientDetailsModal(true);
  };

  const handleAdmitPatient = (patient) => {
    setPreSelectedPatientForAdmission(patient);
    setShowAdmissionModal(true);
  };

  const handleProcessDischarge = (admission) => {
    setSelectedAdmission(admission);
    setShowDischargeModal(true);
  };

  const handlePrintPatient = (admission) => {
    const patient = admission.patientId;
    if (!patient) {
      toast.error('Patient information not available');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow pop-ups to print');
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Patient Record - ${patient.patientId || 'N/A'}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          @page {
            size: A4;
            margin: 15mm 15mm 15mm 15mm;
          }
          body { 
            font-family: 'Segoe UI', Arial, sans-serif; 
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
          .admission-info { 
            background: #f1f5f9; 
            padding: 12px; 
            border-radius: 6px; 
            margin-bottom: 15px;
            break-inside: avoid;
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
              display: none; 
            }
            .section {
              page-break-inside: avoid;
            }
            .admission-info {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="print-container">
        <div class="header">
          <h1>🏥 IHPMS - Integrated Hospital Patient Management System</h1>
          <p>Patient Record - ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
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
              <span class="info-label">Mobile Number</span>
              <span class="info-value">${patient.mobileNumber || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div class="admission-info">
          <div class="section-title">🏥 Current Admission Details</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Admission ID</span>
              <span class="info-value">${admission._id || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Department</span>
              <span class="info-value">${admission.department || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Admission Date</span>
              <span class="info-value">${new Date(admission.admissionDate).toLocaleDateString()}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Assigned Doctor</span>
              <span class="info-value">${admission.assignedDoctor?.name || admission.doctorName || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Status</span>
              <span class="info-value">${admission.status || 'N/A'}</span>
            </div>
          </div>
        </div>

        ${patient.address && (patient.address.street || patient.address.city) ? `
        <div class="section">
          <div class="section-title">📍 Address Information</div>
          <div class="info-value">
            ${patient.address.street || ''}, ${patient.address.city || ''}, ${patient.address.state || ''} - ${patient.address.pinCode || ''}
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
              <span class="info-value">${patient.emergencyContact.relationship || 'N/A'}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Mobile Number</span>
              <span class="info-value">${patient.emergencyContact.mobileNumber || 'N/A'}</span>
            </div>
          </div>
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
  };

  const QuickActionCard = ({ icon: Icon, title, description, onClick, color }) => (
    <button
      onClick={onClick}
      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all p-6 text-left w-full hover:scale-[1.02]"
    >
      <div className={`w-12 h-12 rounded-lg bg-${color}-100 flex items-center justify-center mb-4`}>
        <Icon className={`text-${color}-600`} size={24} />
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </button>
  );

  const StatCard = ({ icon: Icon, title, value, color, subtitle }) => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-12 h-12 rounded-lg bg-${color}-100 flex items-center justify-center`}>
          <Icon className={`text-${color}-600`} size={24} />
        </div>
      </div>
      <div className="text-3xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-sm font-medium text-gray-600 mb-1">{title}</div>
      {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
    </div>
  );

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading staff dashboard..." />;
  }

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <UserCheck className="text-blue-600" size={32} />
            Staff Dashboard
          </h1>
          <p className="text-gray-600 mt-1">Patient Admission & Management</p>
        </div>
        <div className="mt-4 md:mt-0">
          <div className="text-sm text-gray-500">
            <Calendar className="inline mr-2" size={16} />
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="card p-4">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient by ID, Name, or Mobile Number..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button type="submit" className="btn-primary px-6">
            Search
          </button>
        </form>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Activity}
          title="Active Admissions"
          value={stats.activeAdmissions}
          color="blue"
          subtitle="Currently admitted"
        />
        <StatCard
          icon={TrendingUp}
          title="Today's Admissions"
          value={stats.todayAdmissions}
          color="green"
          subtitle="New patients today"
        />
        <StatCard
          icon={UserCheck}
          title="Today's Discharges"
          value={stats.todayDischarges}
          color="purple"
          subtitle="Discharged today"
        />
        <StatCard
          icon={FileCheck}
          title="Discharged Patients"
          value={stats.todayDischarges}
          color="orange"
          subtitle="Total discharged"
          onClick={() => navigate('/discharged-patients')}
        />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        
        {/* Show warning if user is not staff */}
        {currentUser && currentUser.role !== 'staff' && (
          <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-4">
            <div className="flex items-start">
              <AlertCircle className="text-amber-600 mr-3 flex-shrink-0" size={20} />
              <div>
                <h3 className="text-sm font-semibold text-amber-800">Role Restriction</h3>
                <p className="text-sm text-amber-700 mt-1">
                  Patient registration, admission, and discharge operations are restricted to staff members only. 
                  Your current role is <strong className="uppercase">{currentUser.role}</strong>.
                </p>
              </div>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Only show patient registration for staff */}
          {currentUser && currentUser.role === 'staff' && (
            <>
              <QuickActionCard
                icon={UserPlus}
                title="Register Patient"
                description="Create new patient record"
                color="blue"
                onClick={() => setShowPatientModal(true)}
              />
              <QuickActionCard
                icon={Bed}
                title="New Admission"
                description="Admit patient to hospital"
                color="green"
                onClick={() => setShowAdmissionModal(true)}
              />
              <QuickActionCard
                icon={FileText}
                title="Process Discharge"
                description="Discharge patient & generate report"
                color="orange"
                onClick={() => navigate('/discharge-process')}
              />
            </>
          )}
          
          {/* Show these for all authenticated users */}
          <QuickActionCard
            icon={FileCheck}
            title="Discharged Patients"
            description="View all discharged patient records"
            color="purple"
            onClick={() => navigate('/discharged-patients')}
          />
        </div>
      </div>

      {/* Recent Patients */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <UserPlus size={24} className="text-green-600" />
            All Registered Patients
          </h2>
          <button 
            onClick={() => navigate('/staff/patients')}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View All Patients
          </button>
        </div>

        {recentPatients.length > 0 ? (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Age
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Gender
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mobile
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Registered On
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentPatients.filter(patient => patient.status !== 'Discharged').map((patient) => (
                  <tr key={patient._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                      {patient.patientId}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {patient.firstName} {patient.middleName || ''} {patient.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {patient.dateOfBirth ? Math.floor((new Date() - new Date(patient.dateOfBirth)) / 31557600000) : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {patient.gender}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {patient.mobileNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(patient.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                        {patient.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button 
                        onClick={() => handleViewPatient(patient)}
                        className="text-blue-600 hover:text-blue-700 font-medium mr-3"
                      >
                        View
                      </button>
                      <button 
                        onClick={() => handleAdmitPatient(patient)}
                        className="text-green-600 hover:text-green-700 font-medium"
                      >
                        Admit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <UserPlus size={48} className="mx-auto mb-4 opacity-30" />
            <p>No recent patients</p>
          </div>
        )}
      </div>

      {/* Admitted Patients */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Bed size={24} className="text-purple-600" />
            Admitted Patients (Active)
          </h2>
          <button 
            onClick={() => navigate('/active-admissions')}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View All Details
          </button>
        </div>

        {/* Search Input */}
        {recentAdmissions.length > 0 && (
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by patient name or ID..."
                value={admittedPatientsSearch}
                onChange={(e) => setAdmittedPatientsSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {admittedPatientsSearch && (
                <button
                  onClick={() => setAdmittedPatientsSearch('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )}

        {recentAdmissions.length > 0 ? (
          filteredAdmittedPatients.length > 0 ? (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Age
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ward
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Bed No.
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Assigned Doctor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Admission Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAdmittedPatients.map((admission) => (
                  <tr key={admission._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                      {admission.patientId?.patientId || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {admission.patientId?.fullName || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {admission.patientId?.age || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {admission.ward || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {admission.bedNumber || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {admission.assignedDoctor?.name || admission.doctorName || 'Not Assigned'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(admission.admissionDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                        Active
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <button 
                        onClick={() => handleProcessDischarge(admission)}
                        className="text-red-600 hover:text-red-700 font-medium"
                        title="Process Discharge"
                      >
                        Process Discharge
                      </button>
                      <button 
                        onClick={() => handlePrintPatient(admission)}
                        className="text-green-600 hover:text-green-700 font-medium"
                        title="Print Record"
                      >
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <Search size={48} className="mx-auto mb-4 opacity-30" />
              <p className="font-medium">No patients found</p>
              <p className="text-sm mt-1">Try searching with a different name or ID</p>
              <button
                onClick={() => setAdmittedPatientsSearch('')}
                className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Clear search
              </button>
            </div>
          )
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Bed size={48} className="mx-auto mb-4 opacity-30" />
            <p className="font-medium">No Admitted Patients</p>
            <p className="text-sm mt-1">All admitted patients will appear here</p>
          </div>
        )}
      </div>

      {/* Modals */}
      <PatientRegistrationModal
        isOpen={showPatientModal}
        onClose={() => setShowPatientModal(false)}
        onSuccess={handlePatientRegistrationSuccess}
      />

      <PatientDetailsModal
        isOpen={showPatientDetailsModal}
        onClose={() => {
          setShowPatientDetailsModal(false);
          setSelectedPatient(null);
        }}
        patient={selectedPatient}
        onAdmit={handleAdmitPatient}
      />

      <AdmissionFormModal
        isOpen={showAdmissionModal}
        onClose={() => {
          setShowAdmissionModal(false);
          setPreSelectedPatientForAdmission(null);
        }}
        onSuccess={handleAdmissionSuccess}
        preSelectedPatient={preSelectedPatientForAdmission}
      />

      <DischargeModal
        isOpen={showDischargeModal}
        onClose={() => {
          setShowDischargeModal(false);
          setSelectedAdmission(null);
        }}
        admission={selectedAdmission}
        onSuccess={handleDischargeSuccess}
      />
    </div>
  );
};

export default StaffDashboard;
