import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  User,
  Pill,
  ShoppingCart,
  Printer,
  Package,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  UserCheck,
  Bed
} from 'lucide-react';
import { useToast, ToastContainer } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import BillingPaymentModal from '../components/BillingPaymentModal';
import MedicineIssuedRecords from '../components/MedicineIssuedRecords';
import api from '../utils/api';

const StoreDashboard = () => {
  // Patient List State
  const [allPatients, setAllPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [visibleRange] = useState({ start: 0, end: 20 }); // Virtual scrolling - could be dynamic later
  
  // Search & Patient State
  const [searchTerm, setSearchTerm] = useState('');
  const [patient, setPatient] = useState(null);
  const [admission, setAdmission] = useState(null);
  const [prescription, setPrescription] = useState(null);
  
  // Medicine Issue State
  const [issuedMedicines, setIssuedMedicines] = useState([]);
  const [issuing, setIssuing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  
  // Billing Modal State
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [billingData, setBillingData] = useState(null);
  
  // Medicine History
  const [medicineHistory, setMedicineHistory] = useState([]);
  
  // Walk-in Patient
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInPatient, setWalkInPatient] = useState({ name: '', mobile: '' });
  
  // Section Management
  const [activeSection, setActiveSection] = useState('search'); // 'search' or 'records'
  
  // Medicine Records Cache - Persist data when switching tabs
  const [medicineRecordsCache, setMedicineRecordsCache] = useState({
    records: [],
    pagination: { currentPage: 1, totalPages: 1, totalCount: 0, limit: 20 },
    filters: { paymentStatus: 'all', issueType: 'all' },
    searchTerm: '',
    initialized: false
  });
  
  const { toasts, addToast, removeToast } = useToast();
  const receiptRef = useRef();

  // Fetch all patients on component mount
  useEffect(() => {
    fetchAllPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Memoized filtered patients for performance
  const filteredPatientsData = useMemo(() => {
    if (!searchTerm.trim()) {
      return allPatients;
    }

    const term = searchTerm.toLowerCase().trim();
    return allPatients.filter(p => {
      const fullName = `${p.firstName} ${p.lastName}`.toLowerCase();
      const patientId = p.patientId?.toLowerCase() || '';
      return fullName.includes(term) || patientId.includes(term);
    });
  }, [searchTerm, allPatients]);

  // Update state when memoized data changes
  useEffect(() => {
    setFilteredPatients(filteredPatientsData);
  }, [filteredPatientsData]);

  // Memoize visible patients for virtual scrolling
  const visiblePatients = useMemo(() => {
    return filteredPatients.slice(visibleRange.start, visibleRange.end);
  }, [filteredPatients, visibleRange]);

  // Fetch all patients (registered + admitted) from staff dashboard
  const fetchAllPatients = useCallback(async () => {
    try {
      setLoadingPatients(true);
      
      // Fetch all patients from staff endpoint (includes both registered and admitted)
      // Set limit to 1000 to get all patients
      const patientsRes = await api.get('/staff/patients?status=all&limit=1000');
      // API interceptor already returns response.data, so patientsRes IS the data
      const patients = patientsRes?.patients || patientsRes?.data || [];

      // Fetch all active admissions from staff endpoint
      let admissionsMap = {};
      
      try {
        const admissionsRes = await api.get('/staff/admissions');
        // API interceptor already returns response.data, so admissionsRes IS the data
        const admissions = Array.isArray(admissionsRes) ? admissionsRes : (admissionsRes?.data || []);
        
        // Create a map of patientId to active admission
        admissions.forEach(adm => {
          if (adm.status === 'Active' && adm.patientId) {
            // Handle both populated and non-populated patientId
            const patientId = typeof adm.patientId === 'object' ? adm.patientId._id : adm.patientId;
            admissionsMap[patientId] = adm;
          }
        });
      } catch (error) {
        // Continue without admission data - patients will show as "Registered"
      }

      // Combine patient data with admission status
      const enrichedPatients = Array.isArray(patients) ? patients.map((patient) => {
        const activeAdmission = admissionsMap[patient._id];
        
        // Determine status: Check if patient has active admission, otherwise use patient.status
        let status = 'Registered';
        let isAdmitted = false;
        
        if (activeAdmission) {
          status = 'Admitted';
          isAdmitted = true;
        } else if (patient.status === 'Discharged') {
          status = 'Discharged';
          isAdmitted = false;
        } else if (patient.status === 'Admitted') {
          // Patient marked as admitted but no active admission found
          status = 'Admitted (No Active Record)';
          isAdmitted = false;
        }
        
        return {
          ...patient,
          isAdmitted: isAdmitted,
          admissionDetails: activeAdmission || null,
          admissionStatus: status
        };
      }) : [];

      setAllPatients(enrichedPatients);
      setFilteredPatients(enrichedPatients);
      
      // Removed duplicate toast - already shown on mount
    } catch (error) {
      addToast('Failed to load patient list: ' + (error.response?.data?.message || error.message), 'error');
      setAllPatients([]);
      setFilteredPatients([]);
    } finally {
      setLoadingPatients(false);
    }
  }, [addToast]);

  // Fetch medicine history
  const fetchMedicineHistory = useCallback(async (admissionId) => {
    try {
      const response = await api.get(`/store/medicine-history/${admissionId}`);
      setMedicineHistory(response.data || []);
    } catch (error) {
      console.error('Failed to fetch medicine history:', error);
      setMedicineHistory([]);
    }
  }, []);

  // Select patient from list
  const handleSelectPatient = useCallback(async (selectedPatient) => {
    // Clear search immediately when patient is clicked
    setSearchTerm('');
    
    try {
      setPatient(selectedPatient);
      
      const activeAdmission = selectedPatient.admissionDetails;
      setAdmission(activeAdmission);

      // Fetch prescription for this admission (if patient is admitted)
      if (activeAdmission) {
        try {
          const prescriptionRes = await api.get(`/prescriptions/${activeAdmission._id}`);
          setPrescription(prescriptionRes.data);
          
          // Initialize issued medicines from prescription
          const medicinesWithQuantity = prescriptionRes.data.medicines.map(med => ({
            ...med,
            issuedQuantity: 0,
            price: 0,
            totalPrice: 0
          }));
          setIssuedMedicines(medicinesWithQuantity);
        } catch (error) {
          // No prescription found - allow manual entry
          setPrescription(null);
          setIssuedMedicines([]);
        }
      } else {
        // For non-admitted patients, allow manual medicine entry
        setPrescription(null);
        setIssuedMedicines([]);
      }

      // Fetch medicine history (if patient is admitted)
      if (activeAdmission) {
        fetchMedicineHistory(activeAdmission._id);
      } else {
        setMedicineHistory([]);
      }
    } catch (error) {
      console.error('Selection error:', error);
      addToast(error.error || 'Failed to load patient details', 'error');
      setSearchTerm(''); // Clear search even on error
    }
  }, [addToast, fetchMedicineHistory]);

  // Reset search
  const resetSearch = () => {
    setPatient(null);
    setAdmission(null);
    setPrescription(null);
    setIssuedMedicines([]);
    setMedicineHistory([]);
    setSearchTerm('');
  };

  // Update issued quantity
  const handleQuantityChange = (index, quantity) => {
    const updated = [...issuedMedicines];
    const prescribedQty = updated[index].quantity || 9999;
    const newQty = Math.min(Math.max(0, parseInt(quantity) || 0), prescribedQty);
    
    updated[index].issuedQuantity = newQty;
    updated[index].totalPrice = newQty * (updated[index].price || 0);
    setIssuedMedicines(updated);
  };

  // Update medicine price
  const handlePriceChange = (index, price) => {
    const updated = [...issuedMedicines];
    // Remove leading zeros and parse
    const cleanPrice = price.replace(/^0+(?=\d)/, '');
    const newPrice = Math.max(0, parseFloat(cleanPrice) || 0);
    
    updated[index].price = newPrice;
    updated[index].totalPrice = newPrice * (updated[index].issuedQuantity || 0);
    setIssuedMedicines(updated);
  };

  // Calculate total
  const calculateTotal = () => {
    return issuedMedicines.reduce((sum, med) => sum + (med.totalPrice || 0), 0);
  };

  // Issue medicines - Open billing modal
  const handleIssueMedicines = () => {
    // Validate patient is selected
    if (!patient || !patient._id) {
      addToast('Please select a patient first', 'error');
      return;
    }

    const medicinesToIssue = issuedMedicines.filter(med => med.issuedQuantity > 0 && med.price > 0 && med.medicineName.trim());
    
    if (medicinesToIssue.length === 0) {
      addToast('Please add at least one medicine with name, quantity, and price', 'error');
      return;
    }

    // Validate all medicines have required fields
    const invalidMedicines = issuedMedicines.filter(med => 
      med.medicineName.trim() && (!med.issuedQuantity || !med.price)
    );
    
    if (invalidMedicines.length > 0) {
      addToast('Please enter quantity and price for all medicines', 'error');
      return;
    }

    // Determine issue type based on patient status
    let issueType = 'admitted'; // Default: linked to admission
    
    // Check if patient is walk-in
    if (patient.admissionStatus === 'Walk-in') {
      issueType = 'walk-in';
    } else if (!admission) {
      issueType = patient.admissionStatus === 'Discharged' ? 'post-discharge' : 'pharmacy-only';
    } else if (patient.admissionStatus === 'Discharged') {
      issueType = 'post-discharge'; // Override even if old admission exists
    }

    const totalAmount = calculateTotal();

    // Ensure required fields have valid values
    if (!totalAmount || totalAmount <= 0) {
      addToast('Total amount must be greater than 0', 'error');
      return;
    }

    // Prepare billing data and open modal
    setBillingData({
      patient,
      admission,
      prescription,
      medicines: medicinesToIssue,
      totalAmount,
      issueType
    });
    setShowBillingModal(true);
  };

  // Confirm billing and save to backend
  const handleConfirmBilling = async (paymentDetails) => {
    try {
      setIssuing(true);
      setShowBillingModal(false);

      const user = JSON.parse(localStorage.getItem('user'));

      const issueData = {
        patientId: billingData.patient._id,
        admissionId: billingData.admission?._id || null,
        prescriptionId: billingData.prescription?._id || null,
        issueType: billingData.issueType,
        medicines: billingData.medicines.map(med => ({
          medicineId: med.medicineId || null,
          medicineName: med.medicineName.trim(),
          quantity: parseFloat(med.issuedQuantity) || 0,
          price: parseFloat(med.price) || 0,
          totalPrice: parseFloat(med.totalPrice) || 0,
          dosage: med.dosage ? med.dosage.toString() : '',
          frequency: med.frequency || ''
        })),
        totalAmount: parseFloat(paymentDetails.subtotal) || 0,
        paymentDetails: {
          paymentMode: paymentDetails.paymentMode,
          discount: parseFloat(paymentDetails.discount) || 0,
          discountType: paymentDetails.discountType,
          finalAmount: parseFloat(paymentDetails.finalAmount) || 0,
          amountPaid: parseFloat(paymentDetails.amountPaid) || 0,
          dueAmount: parseFloat(paymentDetails.dueAmount) || 0,
          paymentStatus: paymentDetails.paymentStatus,
          notes: paymentDetails.notes || ''
        },
        issuedBy: user?.username || user?.name || 'Store Manager',
        issueDate: new Date().toISOString()
      };

      const response = await api.post('/store/issue-medicines', issueData);

      // Safe response handling - axios interceptor returns response.data directly
      if (!response || typeof response !== 'object') {
        throw new Error('Invalid response from server');
      }

      // Check if operation was successful
      if (response.success !== true) {
        throw new Error(response.error || response.message || 'Failed to issue medicines');
      }

      // Safely extract receipt data
      const receiptNumber = response.receiptNumber || 'N/A';
      const billNumber = response.billNumber || 'N/A';
      const paymentStatus = response.paymentStatus || paymentDetails.paymentStatus;

      // Prepare receipt data with payment details
      setReceiptData({
        patient: billingData.patient,
        admission: billingData.admission,
        medicines: billingData.medicines,
        subtotal: paymentDetails.subtotal,
        discount: paymentDetails.discount,
        finalAmount: paymentDetails.finalAmount,
        paymentMode: paymentDetails.paymentMode,
        amountPaid: paymentDetails.amountPaid,
        dueAmount: paymentDetails.dueAmount,
        paymentStatus: paymentStatus,
        issueDate: new Date(),
        receiptNumber: receiptNumber,
        billNumber: billNumber,
        issuedBy: issueData.issuedBy,
        notes: paymentDetails.notes
      });

      addToast(`Medicine bill generated successfully! Receipt: ${receiptNumber}`, 'success');
      setShowReceipt(true);

      // Refresh medicine history if admission exists
      if (billingData.admission?._id) {
        fetchMedicineHistory(billingData.admission._id);
      }

      // Reset issued quantities
      const resetMedicines = issuedMedicines.map(med => ({
        ...med,
        issuedQuantity: 0,
        totalPrice: 0
      }));
      setIssuedMedicines(resetMedicines);

    } catch (error) {
      console.error('Issue error:', error);
      addToast(error.error || 'Failed to issue medicines', 'error');
    } finally {
      setIssuing(false);
    }
  };

  // Print receipt
  const handlePrintReceipt = () => {
    const printWindow = window.open('', '_blank');
    const printContent = receiptRef.current?.innerHTML || '';
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Medicine Bill - ${receiptData?.receiptNumber || 'Receipt'}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: Arial, sans-serif; 
              margin: 20px; 
              color: #333;
              background: white;
            }
            .text-center { text-align: center; }
            .mb-6 { margin-bottom: 1.5rem; }
            .mb-4 { margin-bottom: 1rem; }
            .mb-3 { margin-bottom: 0.75rem; }
            .mb-2 { margin-bottom: 0.5rem; }
            .mt-1 { margin-top: 0.25rem; }
            .mt-2 { margin-top: 0.5rem; }
            .mt-4 { margin-top: 1rem; }
            .pb-4 { padding-bottom: 1rem; }
            .p-4 { padding: 1rem; }
            .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
            .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }
            .py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
            .pt-4 { padding-top: 1rem; }
            .border-b-2 { border-bottom: 2px solid #d1d5db; }
            .grid { display: grid; }
            .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .gap-4 { gap: 1rem; }
            .gap-3 { gap: 0.75rem; }
            .text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
            .text-lg { font-size: 1.125rem; line-height: 1.75rem; }
            .text-sm { font-size: 0.875rem; line-height: 1.25rem; }
            .text-xs { font-size: 0.75rem; line-height: 1rem; }
            .font-bold { font-weight: 700; }
            .font-semibold { font-weight: 600; }
            .text-gray-900 { color: #111827; }
            .text-gray-700 { color: #374151; }
            .text-gray-600 { color: #4b5563; }
            .text-gray-500 { color: #6b7280; }
            .text-green-700 { color: #15803d; }
            .text-red-600 { color: #dc2626; }
            .text-purple-700 { color: #7e22ce; }
            .bg-gray-50 { background-color: #f9fafb; }
            .bg-blue-50 { background-color: #eff6ff; }
            .bg-gray-100 { background-color: #f3f4f6; }
            .bg-gray-200 { background-color: #e5e7eb; }
            .bg-green-100 { background-color: #dcfce7; }
            .bg-yellow-100 { background-color: #fef3c7; }
            .bg-red-100 { background-color: #fee2e2; }
            .text-green-800 { color: #166534; }
            .text-yellow-800 { color: #854d0e; }
            .text-red-800 { color: #991b1b; }
            .rounded-lg { border-radius: 0.5rem; }
            .rounded-full { border-radius: 9999px; }
            .border-gray-300 { border-color: #d1d5db; }
            .inline-flex { display: inline-flex; }
            .items-center { align-items: center; }
            .justify-center { justify-content: center; }
            .px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
            .py-1 { padding-top: 0.25rem; padding-bottom: 0.25rem; }
            
            table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
            th, td { padding: 0.5rem 0.75rem; text-align: left; }
            th { background-color: #f3f4f6; font-weight: 600; }
            td { border-top: 1px solid #e5e7eb; }
            .text-right { text-align: right; }
            .text-center-td { text-align: center; }
            .divide-y > * + * { border-top: 1px solid #e5e7eb; }
            
            @page { 
              size: A4; 
              margin: 1cm; 
            }
            @media print { 
              body { margin: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN').format(amount || 0);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Handle walk-in patient
  const handleWalkInPatient = () => {
    setShowWalkInModal(true);
  };

  const handleCreateWalkIn = async () => {
    if (!walkInPatient.name.trim()) {
      addToast('Please enter patient name', 'error');
      return;
    }

    try {
      // Create walk-in patient with only name and optional mobile
      const walkInData = {
        firstName: walkInPatient.name.trim(),
        mobileNumber: walkInPatient.mobile?.trim() || undefined
      };

      const response = await api.post('/store/walk-in-patient', walkInData);
      
      // Set as selected patient
      setPatient({
        ...response.patient,
        admissionStatus: 'Walk-in',
        isAdmitted: false
      });
      setAdmission(null);
      setPrescription(null);
      setIssuedMedicines([]);
      setMedicineHistory([]);
      
      setShowWalkInModal(false);
      setWalkInPatient({ name: '', mobile: '' });
      addToast('Walk-in patient created successfully', 'success');
    } catch (error) {
      addToast(error.error || 'Failed to create walk-in patient', 'error');
    }
  };

  // Add manual medicine entry
  const handleAddManualMedicine = () => {
    const newMedicine = {
      medicineId: null,
      medicineName: '',
      dosage: '',
      daysNeeded: '',
      issuedQuantity: 0,
      price: 0,
      totalPrice: 0,
      frequency: ''
    };
    setIssuedMedicines([...issuedMedicines, newMedicine]);
  };

  const handleManualMedicineChange = (index, field, value) => {
    const updated = [...issuedMedicines];
    
    if (field === 'price') {
      // Remove leading zeros from price
      const cleanPrice = value.replace(/^0+(?=\d)/, '');
      updated[index][field] = cleanPrice;
    } else {
      updated[index][field] = value;
    }
    
    // Auto-calculate Issue QTY when dosage or daysNeeded changes
    if (field === 'dosage' || field === 'daysNeeded') {
      const dosage = parseFloat(updated[index].dosage) || 0;
      const days = parseFloat(updated[index].daysNeeded) || 0;
      updated[index].issuedQuantity = dosage * days;
    }
    
    // Recalculate total whenever quantity or price changes
    if (field === 'issuedQuantity' || field === 'price' || field === 'dosage' || field === 'daysNeeded') {
      const qty = parseFloat(updated[index].issuedQuantity) || 0;
      const price = parseFloat(updated[index].price) || 0;
      updated[index].totalPrice = qty * price;
    }
    
    setIssuedMedicines(updated);
  };

  const handleRemoveManualMedicine = (index) => {
    const updated = issuedMedicines.filter((_, i) => i !== index);
    setIssuedMedicines(updated);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Package className="w-8 h-8 text-purple-600" />
          Store Manager Dashboard
        </h1>
        <p className="text-gray-600 mt-1">Medicine management and issuing system</p>
        
        {/* Navigation Tabs */}
        <div className="mt-4 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveSection('search')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeSection === 'search'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4" />
                Patient Search & Issue
              </div>
            </button>
            <button
              onClick={() => setActiveSection('records')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeSection === 'records'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Medicine Issued Records
              </div>
            </button>
          </nav>
        </div>
      </div>

      {/* Content Sections */}
      {activeSection === 'search' && (
        <>
          {/* Patient Search Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Search className="w-5 h-5 text-purple-600" />
          Search Patient - Real-time
        </h2>

        <div className="flex gap-4 mb-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Patient ID or Name (real-time)..."
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              disabled={loadingPatients}
            />
          </div>

          {patient && !searchTerm && (
            <button
              onClick={resetSearch}
              className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
            >
              <XCircle className="w-5 h-5" />
              Clear Selection
            </button>
          )}
          
          <button
            onClick={handleWalkInPatient}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 whitespace-nowrap font-semibold"
          >
            <User className="w-5 h-5" />
            Walk-in Patient
          </button>
        </div>

        {/* Patient List - Show when searching and no patient selected */}
        {!patient && searchTerm && (
          <div className="mt-4 border border-gray-200 rounded-lg max-h-96 overflow-y-auto">
            {loadingPatients ? (
              <div className="p-8 text-center">
                <LoadingSpinner />
                <p className="text-gray-600 mt-2">Loading patients...</p>
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="p-8 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600 font-semibold">No patient found</p>
                <p className="text-sm text-gray-500 mt-1">Try a different search term</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {/* Show count if more than 20 results */}
                {filteredPatients.length > 20 && (
                  <div className="p-3 bg-blue-50 border-b border-blue-200 text-sm text-blue-800">
                    <strong>{filteredPatients.length}</strong> results found. Showing first {Math.min(20, filteredPatients.length)}.
                  </div>
                )}
                {visiblePatients.map((p) => (
                  <div
                    key={p._id}
                    onClick={() => handleSelectPatient(p)}
                    className="p-4 transition-all hover:bg-purple-50 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        {/* Patient Icon */}
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          p.isAdmitted ? 'bg-green-100' : 'bg-gray-200'
                        }`}>
                          {p.isAdmitted ? (
                            <UserCheck className="w-6 h-6 text-green-600" />
                          ) : (
                            <User className="w-6 h-6 text-gray-500" />
                          )}
                        </div>

                        {/* Patient Details */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-bold text-gray-900 text-lg">
                              {p.firstName} {p.lastName}
                            </h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                              p.admissionStatus === 'Admitted'
                                ? 'bg-green-100 text-green-800'
                                : p.admissionStatus === 'Discharged'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-200 text-gray-700'
                            }`}>
                              {p.admissionStatus}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span className="font-semibold">ID: {p.patientId}</span>
                            {p.isAdmitted && p.admissionDetails && (
                              <>
                                <span>•</span>
                                <span>Admission: {p.admissionDetails.admissionId}</span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Bed className="w-4 h-4" />
                                  {p.admissionDetails.ward} - Bed {p.admissionDetails.bedNumber}
                                </span>
                              </>
                            )}
                          </div>
                          {!p.isAdmitted && (
                            <p className="text-xs text-blue-600 mt-1 font-medium">
                              {p.admissionStatus === 'Discharged' 
                                ? 'ℹ Click to issue medicines (Discharged patient)'
                                : 'ℹ Click to issue medicines (Registered patient)'
                              }
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Select Indicator */}
                      <div className="text-purple-600">
                        <CheckCircle className="w-6 h-6" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Show all patients when search is empty and no patient selected */}
        {!patient && !searchTerm && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-600">
                {loadingPatients ? (
                  'Loading patients...'
                ) : (
                  <>
                    Total Patients: <strong>{allPatients.length}</strong> 
                    {' '}({allPatients.filter(p => p.isAdmitted).length} Admitted, 
                    {' '}{allPatients.filter(p => p.admissionStatus === 'Discharged').length} Discharged,
                    {' '}{allPatients.filter(p => p.admissionStatus === 'Registered').length} Registered)
                  </>
                )}
              </p>
              <button
                onClick={fetchAllPatients}
                disabled={loadingPatients}
                className="text-sm text-purple-600 hover:text-purple-700 font-semibold flex items-center gap-1 disabled:opacity-50"
              >
                <Clock className="w-4 h-4" />
                Refresh List
              </button>
            </div>
            <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <Search className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600 font-semibold">Start typing to search patients</p>
              <p className="text-sm text-gray-500 mt-1">
                Search by Patient ID or Name - Results update in real-time
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Patient Details Section */}
      {patient && admission && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Patient Information
            </h2>
            <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
              admission.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
            }`}>
              {admission.status.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Patient ID</p>
              <p className="text-lg font-bold text-gray-900">{patient.patientId}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Patient Name</p>
              <p className="text-lg font-bold text-gray-900">{patient.firstName} {patient.lastName}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Admission ID</p>
              <p className="text-lg font-bold text-gray-900">{admission.admissionId}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Age / Gender</p>
              <p className="text-lg font-semibold text-gray-900">
                {new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()} yrs / {patient.gender}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Department</p>
              <p className="text-lg font-semibold text-gray-900">{admission.department}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Admission Date</p>
              <p className="text-lg font-semibold text-gray-900">{formatDate(admission.admissionDate)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Patient Information - For Non-Admitted Patients */}
      {patient && !admission && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Patient Information
            </h2>
            <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
              patient.admissionStatus === 'Discharged' 
                ? 'bg-blue-100 text-blue-800' 
                : patient.admissionStatus === 'Walk-in'
                ? 'bg-purple-100 text-purple-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {patient.admissionStatus || 'REGISTERED'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Patient ID</p>
              <p className="text-lg font-bold text-gray-900">{patient.patientId}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Patient Name</p>
              <p className="text-lg font-bold text-gray-900">{patient.firstName} {patient.lastName}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Age / Gender</p>
              <p className="text-lg font-semibold text-gray-900">
                {new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()} yrs / {patient.gender}
              </p>
            </div>
            {patient.mobileNumber && patient.mobileNumber !== 'N/A' && (
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Mobile Number</p>
                <p className="text-lg font-semibold text-gray-900">{patient.mobileNumber}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Prescription & Medicine Issue Section */}
      {patient && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Pill className="w-5 h-5 text-green-600" />
              {prescription ? 'Prescription & Medicine Issue' : 'Medicine Issue (Manual Entry)'}
            </h2>
            {prescription && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                Prescribed on: {formatDate(prescription.prescriptionDate)}
              </div>
            )}
          </div>

          {issuedMedicines.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Medicine Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Dosage (Per Day)
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Days Needed
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Issue Qty
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Price/Unit (₹)
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Total (₹)
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {issuedMedicines.map((med, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      {med.medicineId ? (
                        <>
                          <div className="text-sm font-semibold text-gray-900">{med.medicineName}</div>
                          {med.frequency && (
                            <div className="text-xs text-gray-500">{med.frequency}</div>
                          )}
                        </>
                      ) : (
                        <input
                          type="text"
                          value={med.medicineName}
                          onChange={(e) => handleManualMedicineChange(index, 'medicineName', e.target.value)}
                          placeholder="Enter medicine name"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent font-semibold"
                        />
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {med.medicineId ? (
                        <span className="text-sm text-gray-900">{med.dosage || '-'}</span>
                      ) : (
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={(e) => handleManualMedicineChange(index, 'dosage', e.target.value)}
                          placeholder="Dosage"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {med.medicineId ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-blue-100 text-blue-800">
                          {med.quantity}
                        </span>
                      ) : (
                        <input
                          type="number"
                          min="0"
                          value={med.daysNeeded || ''}
                          onChange={(e) => handleManualMedicineChange(index, 'daysNeeded', e.target.value)}
                          onFocus={(e) => e.target.value === '0' && (e.target.value = '')}
                          placeholder="0"
                          className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center font-semibold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="number"
                        min="0"
                        max={med.quantity || 9999}
                        value={med.issuedQuantity || ''}
                        onChange={(e) => {
                          if (med.medicineId) {
                            handleQuantityChange(index, e.target.value);
                          } else {
                            handleManualMedicineChange(index, 'issuedQuantity', e.target.value);
                          }
                        }}
                        onFocus={(e) => e.target.value === '0' && (e.target.value = '')}
                        readOnly={!med.medicineId && (med.dosage || med.daysNeeded)}
                        className={`w-20 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center font-semibold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                          !med.medicineId && (med.dosage || med.daysNeeded) ? 'bg-gray-100 border-gray-300' : 'border-gray-300'
                        }`}
                        placeholder="0"
                        title={!med.medicineId && (med.dosage || med.daysNeeded) ? 'Auto-calculated: Dosage × Days' : ''}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-gray-500">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={med.price || ''}
                          onChange={(e) => {
                            if (med.medicineId) {
                              handlePriceChange(index, e.target.value);
                            } else {
                              handleManualMedicineChange(index, 'price', e.target.value);
                            }
                          }}
                          onFocus={(e) => e.target.value === '0' && (e.target.value = '')}
                          className="w-28 pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent font-semibold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="0.00"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-gray-900">
                          ₹{formatCurrency(med.totalPrice || 0)}
                        </span>
                        {!med.medicineId && (
                          <button
                            onClick={() => handleRemoveManualMedicine(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-purple-50">
                <tr>
                  <td colSpan="5" className="px-4 py-4 text-right text-sm font-bold text-gray-900">
                    TOTAL AMOUNT:
                  </td>
                  <td className="px-4 py-4 text-lg font-bold text-purple-700">
                    ₹{formatCurrency(calculateTotal())}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <Pill className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 font-semibold mb-2">No medicines added yet</p>
              <p className="text-sm text-gray-500 mb-4">Click "Add Medicine" to manually add medicines for this patient</p>
            </div>
          )}

          {/* Add Medicine Button - for non-prescription patients */}
          {!prescription && (
            <div className="mt-4">
              <button
                onClick={handleAddManualMedicine}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-semibold"
              >
                <Pill className="w-5 h-5" />
                Add Medicine
              </button>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 px-4 py-2 rounded-lg border border-amber-200">
              <AlertCircle className="w-4 h-4" />
              Enter quantity to issue and price per unit. Maximum quantity is as prescribed.
            </div>

            <button
              onClick={handleIssueMedicines}
              disabled={issuing || calculateTotal() === 0}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg font-bold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {issuing ? (
                <>
                  <LoadingSpinner size="small" />
                  Issuing...
                </>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" />
                  Issue Medicines
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Medicine History Section */}
      {medicineHistory.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-orange-600" />
            Medicine Issue History
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Medicine
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Amount (₹)
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Issued By
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {medicineHistory.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {formatDate(item.issueDate)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {item.medicineName}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                      ₹{formatCurrency(item.totalPrice)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {item.issuedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* No Patient Selected State */}
      {!patient && !searchTerm && !loadingPatients && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-purple-100 rounded-full mb-4">
            <Search className="w-10 h-10 text-purple-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Real-time Patient Search</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Use the search bar above to find patients. Type Patient ID or Name to see instant results. Only admitted patients can receive medicines.
          </p>
          <div className="inline-flex gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              Real-time Filtering
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              Admitted/Registered Status
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              Auto Billing Update
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 no-print-overlay">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto print:!max-h-none print:!overflow-visible print:!shadow-none print:!rounded-none print:!max-w-full">
            {/* Receipt Content */}
            <div ref={receiptRef} className="p-8 print:!p-6">
              {/* Hospital Header */}
              <div className="text-center mb-6 border-b-2 border-gray-300 pb-4 print:!mb-4 print:!pb-3">
                <h1 className="text-3xl font-bold text-gray-900 mb-2 print:!text-2xl print:!mb-1">
                  🏥 IHPMS Hospital
                </h1>
                <p className="text-sm text-gray-600 print:!text-xs">Integrated Hospital & Pharmacy Management System</p>
                <p className="text-xs text-gray-500 mt-1">Medicine Issue Receipt</p>
              </div>

              {/* Receipt Info */}
              <div className="grid grid-cols-2 gap-4 mb-6 text-sm print:!mb-4 print:!gap-3">
                <div>
                  <p className="font-semibold text-gray-700">Bill No:</p>
                  <p className="text-gray-900">{receiptData.billNumber}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Receipt No:</p>
                  <p className="text-gray-900">{receiptData.receiptNumber}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Date:</p>
                  <p className="text-gray-900">{formatDate(receiptData.issueDate)}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Payment Status:</p>
                  <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                    receiptData.paymentStatus === 'paid' 
                      ? 'bg-green-100 text-green-800' 
                      : receiptData.paymentStatus === 'partial'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {receiptData.paymentStatus?.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Patient Details */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6 print:!mb-4 print:!p-3">
                <h3 className="font-bold text-gray-900 mb-3 print:!mb-2">Patient Details</h3>
                <div className="grid grid-cols-2 gap-3 text-sm print:!gap-2">
                  <div>
                    <span className="text-gray-600">Patient ID:</span>
                    <span className="ml-2 font-semibold text-gray-900">{receiptData.patient.patientId}</span>
                  </div>
                  {receiptData.admission?.admissionId && (
                    <div>
                      <span className="text-gray-600">Admission ID:</span>
                      <span className="ml-2 font-semibold text-gray-900">{receiptData.admission.admissionId}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-600">Patient Name:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      {receiptData.patient.firstName} {receiptData.patient.lastName}
                    </span>
                  </div>
                  {receiptData.admission?.department && (
                    <div>
                      <span className="text-gray-600">Department:</span>
                      <span className="ml-2 font-semibold text-gray-900">{receiptData.admission.department}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Medicines Table */}
              <div className="mb-6 print:!mb-4">
                <h3 className="font-bold text-gray-900 mb-3 print:!mb-2">Medicines Issued</h3>
                <table className="w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700 print:!px-2 print:!py-1">Medicine</th>
                      <th className="px-3 py-2 text-center font-semibold text-gray-700 print:!px-2 print:!py-1">Qty</th>
                      <th className="px-3 py-2 text-right font-semibold text-gray-700 print:!px-2 print:!py-1">Price</th>
                      <th className="px-3 py-2 text-right font-semibold text-gray-700 print:!px-2 print:!py-1">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {receiptData.medicines.map((med, index) => (
                      <tr key={index}>
                        <td className="px-3 py-2 text-gray-900 print:!px-2 print:!py-1">{med.medicineName}</td>
                        <td className="px-3 py-2 text-center text-gray-900 print:!px-2 print:!py-1">{med.issuedQuantity}</td>
                        <td className="px-3 py-2 text-right text-gray-900 print:!px-2 print:!py-1">₹{formatCurrency(med.price)}</td>
                        <td className="px-3 py-2 text-right font-semibold text-gray-900 print:!px-2 print:!py-1">
                          ₹{formatCurrency(med.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-100">
                    <tr>
                      <td colSpan="3" className="px-3 py-2 text-right font-semibold text-gray-700 print:!px-2 print:!py-1">
                        Subtotal:
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-900 print:!px-2 print:!py-1">
                        ₹{formatCurrency(receiptData.subtotal)}
                      </td>
                    </tr>
                    {receiptData.discount > 0 && (
                      <tr>
                        <td colSpan="3" className="px-3 py-2 text-right font-semibold text-gray-700 print:!px-2 print:!py-1">
                          Discount:
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-green-600 print:!px-2 print:!py-1">
                          - ₹{formatCurrency(receiptData.discount)}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-gray-200">
                      <td colSpan="3" className="px-3 py-3 text-right font-bold text-gray-900 print:!px-2 print:!py-1">
                        TOTAL AMOUNT:
                      </td>
                      <td className="px-3 py-3 text-right text-lg font-bold text-purple-700 print:!px-2 print:!py-1 print:!text-base">
                        ₹{formatCurrency(receiptData.finalAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Payment Details */}
              <div className="bg-blue-50 rounded-lg p-4 mb-6 print:!mb-4 print:!p-3">
                <h3 className="font-bold text-gray-900 mb-3 print:!mb-2">Payment Details</h3>
                <div className="grid grid-cols-2 gap-3 text-sm print:!gap-2">
                  <div>
                    <span className="text-gray-600">Payment Mode:</span>
                    <span className="ml-2 font-semibold text-gray-900 uppercase">{receiptData.paymentMode}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Amount Paid:</span>
                    <span className="ml-2 font-semibold text-green-700">₹{formatCurrency(receiptData.amountPaid)}</span>
                  </div>
                  {receiptData.dueAmount > 0 && (
                    <div>
                      <span className="text-gray-600">Due Amount:</span>
                      <span className="ml-2 font-semibold text-red-600">₹{formatCurrency(receiptData.dueAmount)}</span>
                    </div>
                  )}
                  {receiptData.notes && (
                    <div className="col-span-2">
                      <span className="text-gray-600">Notes:</span>
                      <p className="mt-1 text-gray-900">{receiptData.notes}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-300 pt-4 text-xs text-gray-600 print:!pt-3">
                <p><strong>Issued By:</strong> {receiptData.issuedBy}</p>
                {receiptData.admission && (
                  <p className="mt-2 print:!mt-1"><strong>Note:</strong> This amount will be automatically added to your final discharge bill.</p>
                )}
                <p className="mt-4 text-center print:!mt-2">Thank you for choosing IHPMS Hospital</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="border-t border-gray-200 p-6 bg-gray-50 flex gap-4 rounded-b-2xl no-print">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg font-bold transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <Printer className="w-5 h-5" />
                Print Receipt
              </button>
              <button
                onClick={() => setShowReceipt(false)}
                className="flex-1 px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-bold transition-all shadow-md hover:shadow-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Medicine Issued Records Section */}
      {activeSection === 'records' && (
        <MedicineIssuedRecords 
          toast={{ addToast, removeToast }}
          cache={medicineRecordsCache}
          onCacheUpdate={setMedicineRecordsCache}
        />
      )}

      {/* Walk-in Patient Modal */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <User className="w-6 h-6 text-green-600" />
                Create Walk-in Patient
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                For unregistered patients visiting pharmacy only
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Patient Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={walkInPatient.name}
                  onChange={(e) => setWalkInPatient({ ...walkInPatient, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Mobile Number <span className="text-gray-400">(Optional)</span>
                </label>
                <input
                  type="tel"
                  value={walkInPatient.mobile}
                  onChange={(e) => setWalkInPatient({ ...walkInPatient, mobile: e.target.value })}
                  placeholder="Enter mobile number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Walk-in patients are for pharmacy-only transactions. 
                  These records are separate from hospital admissions.
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-4">
              <button
                onClick={handleCreateWalkIn}
                className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold transition-colors"
              >
                Create & Continue
              </button>
              <button
                onClick={() => {
                  setShowWalkInModal(false);
                  setWalkInPatient({ name: '', mobile: '' });
                }}
                className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-bold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Billing & Payment Modal */}
      <BillingPaymentModal
        isOpen={showBillingModal}
        onClose={() => setShowBillingModal(false)}
        onConfirm={handleConfirmBilling}
        data={billingData}
      />
    </div>
  );
};

export default StoreDashboard;
