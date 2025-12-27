import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Printer, Download, ArrowLeft, Building2 } from 'lucide-react';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

const DischargeReportPrint = () => {
  const { reportId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);

  useEffect(() => {
    fetchReport();
  }, [reportId]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const data = await api.get(`/discharge/report/${reportId}`);
      if (data && data.report) {
        setReport(data.report);
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      toast.error('Failed to load discharge report');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Report Not Found</h2>
          <p className="text-gray-600 mb-4">The discharge report you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/discharged-patients')}
            className="text-blue-600 hover:text-blue-800"
          >
            Back to Discharged Patients
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Print Controls - Hidden when printing */}
      <div className="no-print bg-white border-b border-gray-200 p-4 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate('/discharged-patients')}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={20} className="mr-2" />
            Back to List
          </button>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer size={18} />
              Print Report
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report */}
      <div className="max-w-5xl mx-auto bg-white my-6 shadow-lg print:shadow-none print:my-0">
        <div className="p-8 print:p-6">
          {/* Hospital Header */}
          <div className="border-b-2 border-gray-300 pb-6 mb-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <Building2 size={48} className="text-blue-600" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">IHPMS Hospital</h1>
                  <p className="text-sm text-gray-600">Integrated Hospital & Pharmacy Management System</p>
                  <p className="text-sm text-gray-600">Address Line, City, State - PIN</p>
                  <p className="text-sm text-gray-600">Phone: +91-XXXXXXXXXX | Email: info@ihpms.com</p>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-green-100 text-green-800 px-4 py-2 rounded-lg inline-block">
                  <p className="text-xs font-semibold">DISCHARGE REPORT</p>
                </div>
              </div>
            </div>
          </div>

          {/* Report Info */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-sm text-gray-600">Report ID</p>
              <p className="text-lg font-bold text-gray-900">{report.reportId}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Discharge Date</p>
              <p className="text-lg font-bold text-gray-900">
                {new Date(report.dischargeDate).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
            </div>
          </div>

          {/* Patient Information */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Patient Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Patient Name</p>
                <p className="font-semibold text-gray-900">{report.patientName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Patient ID (UHID)</p>
                <p className="font-semibold text-gray-900">{report.patientUHID}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Age / Gender</p>
                <p className="font-semibold text-gray-900">
                  {report.patientAge} Years / {report.patientGender}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Department</p>
                <p className="font-semibold text-gray-900">{report.department}</p>
              </div>
            </div>
          </div>

          {/* Admission Details */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Admission Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Admission Date</p>
                <p className="font-semibold text-gray-900">
                  {new Date(report.admissionDate).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Discharge Date</p>
                <p className="font-semibold text-gray-900">
                  {new Date(report.dischargeDate).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Days</p>
                <p className="font-semibold text-gray-900">{report.totalDays || 'N/A'} Days</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Ward / Bed</p>
                <p className="font-semibold text-gray-900">
                  Ward {report.ward} / Bed {report.bedNumber}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Attending Doctor</p>
                <p className="font-semibold text-gray-900">{report.doctorName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Discharge Type</p>
                <p className="font-semibold text-gray-900">{report.dischargeType || 'Normal'}</p>
              </div>
            </div>
          </div>

          {/* Medical Information */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Medical Information</h2>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 font-semibold">Chief Complaint</p>
              <p className="text-gray-900">{report.chiefComplaint || 'N/A'}</p>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-600 font-semibold">Provisional Diagnosis</p>
              <p className="text-gray-900">{report.provisionalDiagnosis || 'N/A'}</p>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-600 font-semibold">Final Diagnosis</p>
              <p className="text-gray-900 font-semibold">{report.finalDiagnosis}</p>
            </div>

            {report.clinicalFindings && (
              <div className="mb-4">
                <p className="text-sm text-gray-600 font-semibold">Clinical Findings</p>
                <p className="text-gray-900">{report.clinicalFindings}</p>
              </div>
            )}

            {report.investigationResults && (
              <div className="mb-4">
                <p className="text-sm text-gray-600 font-semibold">Investigation Results</p>
                <p className="text-gray-900">{report.investigationResults}</p>
              </div>
            )}

            {report.treatmentGiven && (
              <div className="mb-4">
                <p className="text-sm text-gray-600 font-semibold">Treatment Given</p>
                <p className="text-gray-900">{report.treatmentGiven}</p>
              </div>
            )}

            {report.conditionOnDischarge && (
              <div className="mb-4">
                <p className="text-sm text-gray-600 font-semibold">Condition on Discharge</p>
                <p className="text-gray-900">{report.conditionOnDischarge}</p>
              </div>
            )}
          </div>

          {/* Medicines Summary */}
          {report.medicinesSummary && (
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Medicines Summary</h2>
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-blue-50 p-3 rounded">
                  <p className="text-xs text-gray-600">Total Issued</p>
                  <p className="text-lg font-bold text-blue-600">
                    {report.medicinesSummary.totalIssued || 0}
                  </p>
                </div>
                <div className="bg-green-50 p-3 rounded">
                  <p className="text-xs text-gray-600">Total Returned</p>
                  <p className="text-lg font-bold text-green-600">
                    {report.medicinesSummary.totalReturned || 0}
                  </p>
                </div>
                <div className="bg-purple-50 p-3 rounded">
                  <p className="text-xs text-gray-600">Net Consumed</p>
                  <p className="text-lg font-bold text-purple-600">
                    {report.medicinesSummary.netConsumed || 0}
                  </p>
                </div>
                <div className="bg-orange-50 p-3 rounded">
                  <p className="text-xs text-gray-600">Medicine Cost</p>
                  <p className="text-lg font-bold text-orange-600">
                    ₹{report.medicinesSummary.totalCost?.toLocaleString('en-IN') || '0'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Discharge Advice */}
          {report.dischargeAdvice && (
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Discharge Advice</h2>
              <p className="text-gray-900">{report.dischargeAdvice}</p>
            </div>
          )}

          {/* Follow-up Instructions */}
          {report.followUpInstructions && (
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Follow-up Instructions</h2>
              <p className="text-gray-900">{report.followUpInstructions}</p>
              {report.followUpDate && (
                <p className="text-sm text-gray-600 mt-2">
                  Follow-up Date: {new Date(report.followUpDate).toLocaleDateString('en-IN')}
                </p>
              )}
            </div>
          )}

          {/* Billing Details */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Billing Details</h2>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Bed Charges:</span>
                  <span className="font-semibold">
                    ₹{report.billing?.bedCharges?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Doctor Charges:</span>
                  <span className="font-semibold">
                    ₹{report.billing?.doctorCharges?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Medicine Charges:</span>
                  <span className="font-semibold">
                    ₹{report.billing?.medicineCharges?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Other Charges:</span>
                  <span className="font-semibold">
                    ₹{report.billing?.otherCharges?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-semibold">
                    ₹{report.billing?.subtotal?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span>Discount:</span>
                  <span className="font-semibold">
                    - ₹{report.billing?.discount?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="border-t-2 border-gray-400 pt-2 flex justify-between text-lg">
                  <span className="font-bold text-gray-900">Total Bill:</span>
                  <span className="font-bold text-gray-900">
                    ₹{report.billing?.totalBill?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span className="font-semibold">Amount Paid:</span>
                  <span className="font-semibold">
                    ₹{report.billing?.amountPaid?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Pending Amount:</span>
                  <span className="font-semibold text-orange-600">
                    ₹{report.billing?.pendingAmount?.toLocaleString('en-IN') || '0'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment Status:</span>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                    report.billing?.paymentStatus === 'Paid' 
                      ? 'bg-green-100 text-green-800'
                      : report.billing?.paymentStatus === 'Partial'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {report.billing?.paymentStatus || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          {report.payment && (
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">Payment Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Payment Mode</p>
                  <p className="font-semibold text-gray-900">{report.payment.paymentMode || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Transaction ID</p>
                  <p className="font-semibold text-gray-900">{report.payment.transactionId || 'N/A'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-12 pt-6 border-t-2 border-gray-300">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-sm text-gray-600 mb-12">Prepared By</p>
                <div className="border-t border-gray-400 pt-2">
                  <p className="text-sm font-semibold">{report.generatedBy?.name || 'Staff'}</p>
                  <p className="text-xs text-gray-600">Authorized Signatory</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-12">Attending Doctor</p>
                <div className="border-t border-gray-400 pt-2">
                  <p className="text-sm font-semibold">{report.doctorName || 'N/A'}</p>
                  <p className="text-xs text-gray-600">Medical Officer</p>
                </div>
              </div>
            </div>
            <div className="mt-8 text-center text-xs text-gray-500">
              <p>This is a computer-generated document. No signature required.</p>
              <p className="mt-1">Generated on: {new Date().toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style jsx>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            margin: 0;
            padding: 0;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:my-0 {
            margin-top: 0 !important;
            margin-bottom: 0 !important;
          }
          .print\\:p-6 {
            padding: 1.5rem !important;
          }
        }
      `}</style>
    </div>
  );
};

export default DischargeReportPrint;
