import React, { useState, useEffect } from 'react';
import { X, CreditCard, Wallet, DollarSign, Receipt, CheckCircle } from 'lucide-react';

const BillingPaymentModal = ({ isOpen, onClose, onConfirm, data }) => {
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('amount'); // 'amount' or 'percentage'
  const [paymentMode, setPaymentMode] = useState('cash');
  const [amountPaid, setAmountPaid] = useState(0);
  const [notes, setNotes] = useState('');
  const [payLater, setPayLater] = useState(false);

  // Calculate amounts
  const subtotal = data?.totalAmount || 0;
  const discountAmount = discountType === 'percentage' 
    ? (subtotal * discount) / 100 
    : discount;
  const finalAmount = Math.max(0, subtotal - discountAmount);
  const dueAmount = payLater ? finalAmount : Math.max(0, finalAmount - amountPaid);
  const paymentStatus = payLater ? 'unpaid' : (dueAmount === 0 ? 'paid' : dueAmount < finalAmount ? 'partial' : 'unpaid');

  // Initialize amount paid to final amount
  useEffect(() => {
    if (isOpen && !payLater) {
      setAmountPaid(finalAmount);
    } else if (payLater) {
      setAmountPaid(0);
    }
  }, [isOpen, finalAmount, payLater]);

  // Auto-calculate amount paid when final amount changes
  useEffect(() => {
    if (paymentMode === 'cash' && amountPaid === 0 && !payLater) {
      setAmountPaid(finalAmount);
    }
  }, [finalAmount, paymentMode, amountPaid, payLater]);

  const handleConfirm = () => {
    const paymentDetails = {
      subtotal,
      discount: discountAmount,
      discountType,
      finalAmount,
      paymentMode: payLater ? 'unpaid' : paymentMode,
      amountPaid: payLater ? 0 : (parseFloat(amountPaid) || 0),
      dueAmount: payLater ? finalAmount : dueAmount,
      paymentStatus: payLater ? 'unpaid' : paymentStatus,
      notes: notes.trim()
    };

    onConfirm(paymentDetails);
  };

  const handleDiscountChange = (value) => {
    const numValue = parseFloat(value) || 0;
    if (discountType === 'percentage') {
      setDiscount(Math.min(100, Math.max(0, numValue)));
    } else {
      setDiscount(Math.min(subtotal, Math.max(0, numValue)));
    }
  };

  const handleAmountPaidChange = (value) => {
    const numValue = parseFloat(value) || 0;
    setAmountPaid(Math.min(finalAmount, Math.max(0, numValue)));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Receipt className="w-6 h-6" />
            Billing & Payment
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Patient Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Patient Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-600">Patient ID</p>
                <p className="font-semibold text-gray-900">{data?.patient?.patientId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Name</p>
                <p className="font-semibold text-gray-900">
                  {data?.patient?.firstName} {data?.patient?.lastName}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Status</p>
                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                  data?.patient?.admissionStatus === 'Admitted' 
                    ? 'bg-green-100 text-green-800' 
                    : data?.patient?.admissionStatus === 'Discharged'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {data?.patient?.admissionStatus || 'REGISTERED'}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-600">Issue Type</p>
                <p className="font-semibold text-purple-600 uppercase">{data?.issueType}</p>
              </div>
            </div>
          </div>

          {/* Medicines List */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Medicines</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">Medicine</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase">Dosage</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase">Qty</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">Price/Unit</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data?.medicines?.map((med, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold text-gray-900">{med.medicineName}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{med.dosage || '-'}</td>
                        <td className="px-4 py-3 text-center font-semibold text-gray-900">{med.issuedQuantity || 0}</td>
                        <td className="px-4 py-3 text-right text-gray-900">₹{(parseFloat(med.price) || 0).toFixed(2)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">₹{(parseFloat(med.totalPrice) || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Billing Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Discount & Payment */}
            <div className="space-y-4">
              {/* Discount */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Discount (Optional)</h3>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDiscountType('amount')}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        discountType === 'amount'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Amount (₹)
                    </button>
                    <button
                      onClick={() => setDiscountType('percentage')}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        discountType === 'percentage'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Percentage (%)
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max={discountType === 'percentage' ? 100 : subtotal}
                      step={discountType === 'percentage' ? 1 : 0.01}
                      value={discount || ''}
                      onChange={(e) => handleDiscountChange(e.target.value)}
                      placeholder="0"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="absolute right-3 top-2 text-gray-500">
                      {discountType === 'percentage' ? '%' : '₹'}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <p className="text-sm text-green-600 font-semibold">
                      Discount: ₹{discountAmount.toFixed(2)}
                    </p>
                  )}
                </div>
              </div>

              {/* Payment Mode */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Mode</h3>
                
                {/* Pay Later Toggle */}
                <div className="mb-3 p-3 bg-blue-50 rounded-lg flex items-center justify-between">
                  <span className="text-sm font-semibold text-blue-900">Pay Later (Bill on Credit)</span>
                  <button
                    onClick={() => setPayLater(!payLater)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      payLater ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        payLater ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {!payLater && (
                  <div className="grid grid-cols-3 gap-2">
                    {['cash', 'card', 'upi'].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setPaymentMode(mode)}
                        className={`px-4 py-3 rounded-lg text-sm font-semibold transition-colors flex flex-col items-center gap-1 ${
                          paymentMode === mode
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {mode === 'cash' && <Wallet className="w-5 h-5" />}
                        {mode === 'card' && <CreditCard className="w-5 h-5" />}
                        {mode === 'upi' && <DollarSign className="w-5 h-5" />}
                        {mode.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Amount Paid */}
              {!payLater && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Amount Paid</h3>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-gray-500">₹</span>
                    <input
                    type="number"
                    min="0"
                    max={finalAmount}
                    step="0.01"
                    value={amountPaid || ''}
                    onChange={(e) => handleAmountPaidChange(e.target.value)}
                    className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent font-semibold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
              )}

              {/* Pay Later Info */}
              {payLater && (
                <div className="border border-blue-200 bg-blue-50 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-2">Pay Later Selected</h3>
                  <p className="text-sm text-blue-800">
                    This bill will be marked as <strong>Unpaid</strong>. The patient can settle payment later or at discharge.
                  </p>
                </div>
              )}

              {/* Notes */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Notes (Optional)</h3>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes or remarks..."
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            {/* Right: Summary */}
            <div>
              <div className="border border-gray-200 rounded-lg p-4 space-y-3 bg-gray-50">
                <h3 className="font-semibold text-gray-900 mb-4">Payment Summary</h3>
                
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold text-gray-900">₹{subtotal.toFixed(2)}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Discount</span>
                    <span className="font-semibold text-green-600">- ₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center py-3 border-b-2 border-gray-300">
                  <span className="text-lg font-bold text-gray-900">Final Amount</span>
                  <span className="text-2xl font-bold text-purple-600">₹{finalAmount.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">Amount Paid</span>
                  <span className="font-semibold text-gray-900">₹{(payLater ? 0 : amountPaid).toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">Due Amount</span>
                  <span className={`font-bold text-lg ${dueAmount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    ₹{dueAmount.toFixed(2)}
                  </span>
                </div>

                {/* Payment Status Badge */}
                <div className="pt-3">
                  <div className={`px-4 py-2 rounded-lg text-center font-semibold ${
                    payLater ? 'bg-blue-100 text-blue-800' :
                    paymentStatus === 'paid' 
                      ? 'bg-green-100 text-green-800' 
                      : paymentStatus === 'partial'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {payLater && '⏱ PAY LATER'}
                    {!payLater && paymentStatus === 'paid' && '✓ FULLY PAID'}
                    {!payLater && paymentStatus === 'partial' && '⚠ PARTIAL PAYMENT'}
                    {!payLater && paymentStatus === 'unpaid' && '✗ UNPAID'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={!payLater && amountPaid === 0}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              {payLater ? 'Generate Bill (Pay Later)' : 'Confirm & Generate Bill'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingPaymentModal;
