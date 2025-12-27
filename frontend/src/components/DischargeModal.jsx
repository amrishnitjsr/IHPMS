import React, { useState, useEffect, useMemo } from 'react';
import { X, User, IndianRupee, FileText, CreditCard, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';

const DischargeModal = ({ isOpen, onClose, admission, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    finalDiagnosis: '',
    clinicalFindings: '',
    treatmentGiven: '',
    dischargeAdvice: '',
    followUpInstructions: '',
    followUpDate: '',
    conditionOnDischarge: 'Improved',
    dischargeType: 'Normal',
    
    // Billing
    bedChargesPerDay: 500,
    doctorConsultationCharges: 1000,
    medicineCharges: 0,
    otherCharges: 0,
    discount: 0,
    
    // Payment
    paymentMode: 'Cash',
    transactionId: '',
    amountPaid: 0
  });

  // Calculate days of admission
  const daysAdmitted = useMemo(() => {
    if (!admission?.admissionDate) return 0;
    const admitDate = new Date(admission.admissionDate);
    const today = new Date();
    const diffTime = Math.abs(today - admitDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 1; // At least 1 day
  }, [admission]);

  // Calculate total bill
  const totalBill = useMemo(() => {
    const bedCharges = formData.bedChargesPerDay * daysAdmitted;
    const subtotal = bedCharges + 
                     formData.doctorConsultationCharges + 
                     formData.medicineCharges + 
                     formData.otherCharges;
    return Math.max(0, subtotal);
  }, [formData, daysAdmitted]);

  // Calculate final payable amount after discount
  const finalPayableAmount = useMemo(() => {
    return Math.max(0, totalBill - formData.discount);
  }, [totalBill, formData.discount]);

  // Calculate pending amount
  const pendingAmount = useMemo(() => {
    return Math.max(0, finalPayableAmount - formData.amountPaid);
  }, [finalPayableAmount, formData.amountPaid]);

  // Auto-calculate payment status
  const paymentStatus = useMemo(() => {
    if (formData.amountPaid === 0) return 'Due';
    if (formData.amountPaid >= finalPayableAmount) return 'Paid';
    return 'Partial';
  }, [formData.amountPaid, finalPayableAmount]);

  useEffect(() => {
    if (admission) {
      setFormData(prev => ({
        ...prev,
        finalDiagnosis: admission.provisionalDiagnosis || '',
        clinicalFindings: admission.chiefComplaint || '',
        medicineCharges: admission.medicineSummary?.totalCost || 0
      }));
    }
  }, [admission]);

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    
    if (type === 'number') {
      // Remove leading zeros and parse as float
      const numValue = value === '' ? 0 : parseFloat(value.replace(/^0+/, '') || 0);
      setFormData(prev => ({
        ...prev,
        [name]: Math.max(0, numValue) // Prevent negative values
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const validateForm = () => {
    if (!formData.finalDiagnosis.trim()) {
      toast.error('Final diagnosis is required');
      return false;
    }

    if (!formData.conditionOnDischarge) {
      toast.error('Condition on discharge is required');
      return false;
    }

    if (formData.amountPaid > finalPayableAmount) {
      toast.error('Amount paid cannot exceed final payable amount');
      return false;
    }

    if (formData.discount > totalBill) {
      toast.error('Discount cannot exceed total bill amount');
      return false;
    }

    if (formData.paymentMode !== 'Cash' && !formData.transactionId.trim()) {
      toast.error('Transaction ID is required for non-cash payments');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const payload = {
        admissionId: admission._id,
        finalDiagnosis: formData.finalDiagnosis,
        clinicalFindings: formData.clinicalFindings,
        treatmentGiven: formData.treatmentGiven,
        dischargeAdvice: formData.dischargeAdvice,
        followUpInstructions: formData.followUpInstructions,
        followUpDate: formData.followUpDate || null,
        conditionOnDischarge: formData.conditionOnDischarge,
        dischargeType: formData.dischargeType,
        
        // Billing details
        billing: {
          bedCharges: formData.bedChargesPerDay * daysAdmitted,
          bedChargesPerDay: formData.bedChargesPerDay,
          daysAdmitted,
          doctorConsultationCharges: formData.doctorConsultationCharges,
          medicineCharges: formData.medicineCharges,
          otherCharges: formData.otherCharges,
          subtotal: totalBill,
          discount: formData.discount,
          totalBill: finalPayableAmount,
          amountPaid: formData.amountPaid,
          pendingAmount,
          paymentStatus
        },
        
        // Payment details
        payment: {
          paymentMode: formData.paymentMode,
          transactionId: formData.transactionId,
          paymentDate: new Date(),
          paymentStatus
        }
      };

      const response = await api.post('/discharge/initiate', payload);

      toast.success(`Patient ${admission.patientId.firstName} ${admission.patientId.lastName} discharged successfully!`);
      
      if (onSuccess) {
        onSuccess(response.dischargeReport);
      }
      
      onClose();
      resetForm();

    } catch (error) {
      console.error('❌ Discharge error:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      const message = error.response?.data?.message || error.message || 'Failed to discharge patient';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      finalDiagnosis: '',
      clinicalFindings: '',
      treatmentGiven: '',
      dischargeAdvice: '',
      followUpInstructions: '',
      followUpDate: '',
      conditionOnDischarge: 'Improved',
      dischargeType: 'Normal',
      bedChargesPerDay: 500,
      doctorConsultationCharges: 1000,
      medicineCharges: 0,
      otherCharges: 0,
      discount: 0,
      paymentMode: 'Cash',
      transactionId: '',
      amountPaid: 0
    });
  };

  if (!isOpen || !admission) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <style>
        {`
          /* Remove spinner arrows from number inputs */
          input[type="number"]::-webkit-inner-spin-button,
          input[type="number"]::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
          }
          input[type="number"] {
            -moz-appearance: textfield;
          }
        `}
      </style>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-red-50 to-orange-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <FileText className="text-red-600" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Process Discharge</h2>
              <p className="text-sm text-gray-600">Complete discharge and billing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={loading}
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          
          {/* Patient Details - Read Only */}
          <div className="mb-6 bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h3 className="text-lg font-semibold mb-3 text-blue-900 flex items-center gap-2">
              <User size={20} />
              Patient Information
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Patient ID</p>
                <p className="font-semibold text-gray-900">{admission.patientId?.patientId || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-600">Name</p>
                <p className="font-semibold text-gray-900">{admission.patientId?.fullName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-600">Age / Gender</p>
                <p className="font-semibold text-gray-900">
                  {admission.patientId?.age || 'N/A'} / {admission.patientId?.gender || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Admission Date</p>
                <p className="font-semibold text-gray-900">
                  {new Date(admission.admissionDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Ward / Bed</p>
                <p className="font-semibold text-gray-900">
                  {admission.ward} / {admission.bedNumber}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Assigned Doctor</p>
                <p className="font-semibold text-gray-900">
                  {admission.assignedDoctor?.name || admission.doctorName || 'Not Assigned'}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Department</p>
                <p className="font-semibold text-gray-900">{admission.department || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-600">Days Admitted</p>
                <p className="font-semibold text-blue-600 text-lg">{daysAdmitted} days</p>
              </div>
            </div>
          </div>

          {/* Treatment Summary */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3 text-gray-900 flex items-center gap-2">
              <FileText size={20} />
              Treatment Summary
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Final Diagnosis <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="finalDiagnosis"
                  value={formData.finalDiagnosis}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter final diagnosis..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Clinical Findings
                </label>
                <textarea
                  name="clinicalFindings"
                  value={formData.clinicalFindings}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter clinical findings..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Treatment Given
                </label>
                <textarea
                  name="treatmentGiven"
                  value={formData.treatmentGiven}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter treatment details..."
                />
              </div>
            </div>
          </div>

          {/* Billing Section */}
          <div className="mb-6 bg-green-50 rounded-lg p-4 border border-green-200">
            <h3 className="text-lg font-semibold mb-3 text-green-900 flex items-center gap-2">
              <IndianRupee size={20} />
              Billing Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Bed Charges (Per Day)
                </label>
                <input
                  type="number"
                  name="bedChargesPerDay"
                  value={formData.bedChargesPerDay}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  min="0"
                  step="0.01"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Total: ₹{(formData.bedChargesPerDay * daysAdmitted).toFixed(2)} ({daysAdmitted} days)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Doctor Consultation Charges
                </label>
                <input
                  type="number"
                  name="doctorConsultationCharges"
                  value={formData.doctorConsultationCharges}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Medicine Charges
                </label>
                <input
                  type="number"
                  name="medicineCharges"
                  value={formData.medicineCharges}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Other Service Charges
                </label>
                <input
                  type="number"
                  name="otherCharges"
                  value={formData.otherCharges}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Discount (Optional)
                </label>
                <input
                  type="number"
                  name="discount"
                  value={formData.discount}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  min="0"
                  max={totalBill}
                  step="0.01"
                />
              </div>
            </div>

            {/* Total Summary */}
            <div className="mt-4 space-y-2">
              <div className="p-3 bg-white rounded-lg border border-green-200">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-semibold text-gray-800">₹{totalBill.toFixed(2)}</span>
                </div>
                {formData.discount > 0 && (
                  <>
                    <div className="flex justify-between items-center text-sm mt-2">
                      <span className="text-gray-600">Discount:</span>
                      <span className="font-semibold text-red-600">- ₹{formData.discount.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-gray-200 mt-2 pt-2"></div>
                  </>
                )}
                <div className="flex justify-between items-center mt-2">
                  <span className="font-bold text-gray-700 text-lg">Final Payable Amount:</span>
                  <span className="text-2xl font-bold text-green-700">₹{finalPayableAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Information */}
          <div className="mb-6 bg-purple-50 rounded-lg p-4 border border-purple-200">
            <h3 className="text-lg font-semibold mb-3 text-purple-900 flex items-center gap-2">
              <CreditCard size={20} />
              Payment Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Payment Mode <span className="text-red-500">*</span>
                </label>
                <select
                  name="paymentMode"
                  value={formData.paymentMode}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Online">Online Banking</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Transaction ID {formData.paymentMode !== 'Cash' && <span className="text-red-500">*</span>}
                </label>
                <input
                  type="text"
                  name="transactionId"
                  value={formData.transactionId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder={formData.paymentMode === 'Cash' ? 'N/A for cash' : 'Enter transaction ID'}
                  disabled={formData.paymentMode === 'Cash'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Amount Paid <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-semibold">₹</span>
                  <input
                    type="number"
                    name="amountPaid"
                    value={formData.amountPaid}
                    onChange={handleInputChange}
                    className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    min="0"
                    max={finalPayableAmount}
                    step="0.01"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Payment Status (Auto-calculated)
                </label>
                <div className={`w-full px-3 py-2 border-2 rounded-lg font-semibold text-center ${
                  paymentStatus === 'Paid' ? 'bg-green-100 border-green-500 text-green-800' :
                  paymentStatus === 'Partial' ? 'bg-yellow-100 border-yellow-500 text-yellow-800' :
                  'bg-red-100 border-red-500 text-red-800'
                }`}>
                  {paymentStatus}
                </div>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="mt-4 p-4 bg-white rounded-lg border-2 border-purple-300">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-600">Total Amount:</p>
                  <p className="font-bold text-xl text-purple-700">₹{finalPayableAmount.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-600">Amount Paid:</p>
                  <p className="font-bold text-xl text-green-700">₹{formData.amountPaid.toFixed(2)}</p>
                </div>
              </div>
              <div className="border-t border-gray-200 mt-3 pt-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-gray-700">Pending Amount:</span>
                  <span className={`text-2xl font-bold ${pendingAmount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    ₹{pendingAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Pending Amount Alert */}
            {pendingAmount > 0 && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-300 rounded-lg flex items-start gap-2">
                <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                  <p className="font-semibold text-yellow-800">Pending Payment: ₹{pendingAmount.toFixed(2)}</p>
                  <p className="text-sm text-yellow-700">
                    Patient will be discharged with {paymentStatus.toLowerCase()} payment status
                  </p>
                </div>
              </div>
            )}

            {pendingAmount === 0 && formData.amountPaid > 0 && (
              <div className="mt-4 p-3 bg-green-50 border border-green-300 rounded-lg">
                <p className="font-semibold text-green-800">✓ Payment Complete - Fully Paid</p>
              </div>
            )}
          </div>

          {/* Discharge Instructions */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3 text-gray-900">Discharge Instructions</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Discharge Advice
                </label>
                <textarea
                  name="dischargeAdvice"
                  value={formData.dischargeAdvice}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter discharge advice for patient..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  Follow-up Instructions
                </label>
                <textarea
                  name="followUpInstructions"
                  value={formData.followUpInstructions}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter follow-up instructions..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700">
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    name="followUpDate"
                    value={formData.followUpDate}
                    onChange={handleInputChange}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700">
                    Condition on Discharge <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="conditionOnDischarge"
                    value={formData.conditionOnDischarge}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="Improved">Improved</option>
                    <option value="Recovered">Recovered</option>
                    <option value="Same">Same</option>
                    <option value="Worsened">Worsened</option>
                    <option value="LAMA">LAMA (Left Against Medical Advice)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700">
                    Discharge Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="dischargeType"
                    value={formData.dischargeType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="Normal">Normal</option>
                    <option value="LAMA">LAMA</option>
                    <option value="Absconded">Absconded</option>
                    <option value="Transferred">Transferred</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <FileText size={20} />
                  Confirm Discharge
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DischargeModal;
