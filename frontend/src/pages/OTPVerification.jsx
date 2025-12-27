import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Delete, 
  User,
  Shield,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import api from '../utils/api';

const OTPVerification = () => {
  const [otp, setOtp] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [transactionDetails, setTransactionDetails] = useState(null);

  const handleNumberClick = (num) => {
    if (otp.length < 4) {
      setOtp(otp + num);
      setError('');
    }
  };

  const handleDelete = () => {
    setOtp(otp.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setOtp('');
    setError('');
  };

  const handleVerify = async () => {
    if (otp.length !== 4) {
      setError('Please enter a 4-digit OTP');
      return;
    }

    if (!transactionId.trim()) {
      setError('Please enter Transaction ID');
      return;
    }

    setVerifying(true);
    setError('');

    try {
      const response = await api.put(`/verify-delivery/${transactionId}`, {
        otp: otp
      });

      if (response.data.success) {
        setSuccess(true);
        setTransactionDetails(response.data.data.transaction);
        
        // Auto reset after 5 seconds
        setTimeout(() => {
          handleReset();
        }, 5000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP. Please try again.');
      setOtp('');
    } finally {
      setVerifying(false);
    }
  };

  const handleReset = () => {
    setOtp('');
    setTransactionId('');
    setSuccess(false);
    setError('');
    setTransactionDetails(null);
  };

  const NumberButton = ({ number }) => (
    <button
      onClick={() => handleNumberClick(number)}
      disabled={verifying || success}
      className="aspect-square bg-white hover:bg-primary-50 border-2 border-gray-200 hover:border-primary-500 rounded-2xl text-2xl font-bold text-gray-900 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
    >
      {number}
    </button>
  );

  if (success && transactionDetails) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-green-50 to-emerald-50">
        <div className="w-full max-w-md">
          <div className="card text-center space-y-6 animate-fadeIn">
            {/* Success Animation */}
            <div className="relative">
              <div className="mx-auto w-24 h-24 bg-green-100 rounded-full flex items-center justify-center animate-bounce-slow">
                <CheckCircle2 className="text-green-600" size={56} />
              </div>
              <div className="absolute inset-0 bg-green-200 rounded-full animate-ping opacity-25"></div>
            </div>

            {/* Success Message */}
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                Delivery Verified!
              </h2>
              <p className="text-gray-600">
                Medicine successfully delivered to patient
              </p>
            </div>

            {/* Transaction Details */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-3 text-left">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Patient:</span>
                <span className="font-semibold text-gray-900">
                  {transactionDetails.patient.name}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">UHID:</span>
                <span className="font-mono font-semibold text-gray-900">
                  {transactionDetails.patient.UHID}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Bed:</span>
                <span className="font-semibold text-gray-900">
                  {transactionDetails.patient.bedNumber}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Medicine:</span>
                <span className="font-semibold text-gray-900">
                  {transactionDetails.medicine.name}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Quantity:</span>
                <span className="font-semibold text-gray-900">
                  {transactionDetails.medicine.quantity} units
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Ward Boy:</span>
                <span className="font-semibold text-gray-900">
                  {transactionDetails.wardBoy.name}
                </span>
              </div>
            </div>

            {/* Return Button */}
            <button
              onClick={handleReset}
              className="w-full btn-primary"
            >
              Verify Another Delivery
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 to-blue-50">
      <div className="w-full max-w-md">
        <div className="card space-y-6">
          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
              <Shield className="text-primary-600" size={32} />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              OTP Verification
            </h1>
            <p className="text-gray-600 mt-2">
              Enter the 4-digit OTP from Ward Boy
            </p>
          </div>

          {/* Transaction ID Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Transaction ID
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="Enter transaction ID"
              className="input-field"
              disabled={verifying || success}
            />
          </div>

          {/* OTP Display */}
          <div className="bg-gray-50 rounded-xl p-6 border-2 border-gray-200">
            <div className="flex justify-center gap-3 mb-2">
              {[0, 1, 2, 3].map((index) => (
                <div
                  key={index}
                  className={`w-14 h-14 md:w-16 md:h-16 border-2 rounded-xl flex items-center justify-center text-2xl md:text-3xl font-bold transition-all ${
                    otp[index]
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-300 bg-white text-gray-400'
                  }`}
                >
                  {otp[index] ? '•' : ''}
                </div>
              ))}
            </div>
            <div className="text-center text-sm text-gray-500">
              {otp.length}/4 digits entered
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm animate-shake">
              <XCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Numeric Keypad */}
          <div className="space-y-3">
            {/* Numbers 1-3 */}
            <div className="grid grid-cols-3 gap-3">
              <NumberButton number="1" />
              <NumberButton number="2" />
              <NumberButton number="3" />
            </div>

            {/* Numbers 4-6 */}
            <div className="grid grid-cols-3 gap-3">
              <NumberButton number="4" />
              <NumberButton number="5" />
              <NumberButton number="6" />
            </div>

            {/* Numbers 7-9 */}
            <div className="grid grid-cols-3 gap-3">
              <NumberButton number="7" />
              <NumberButton number="8" />
              <NumberButton number="9" />
            </div>

            {/* Clear, 0, Delete */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={handleClear}
                disabled={verifying || success || otp.length === 0}
                className="aspect-square bg-gray-100 hover:bg-gray-200 border-2 border-gray-200 rounded-2xl text-sm font-semibold text-gray-700 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear
              </button>
              
              <NumberButton number="0" />
              
              <button
                onClick={handleDelete}
                disabled={verifying || success || otp.length === 0}
                className="aspect-square bg-red-50 hover:bg-red-100 border-2 border-red-200 hover:border-red-400 rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                <Delete className="text-red-600" size={28} />
              </button>
            </div>
          </div>

          {/* Verify Button */}
          <button
            onClick={handleVerify}
            disabled={otp.length !== 4 || verifying || !transactionId}
            className="w-full btn-primary py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {verifying ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Verifying...
              </>
            ) : (
              <>
                <CheckCircle2 size={20} />
                Verify OTP
              </>
            )}
          </button>

          {/* Additional Info */}
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
              <User size={16} />
              <span>Nurse Verification Required</span>
            </div>
            <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Resend OTP →
            </button>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-2 text-sm">📱 Instructions</h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• Enter the transaction ID from the delivery note</li>
            <li>• Ask the Ward Boy for the 4-digit OTP</li>
            <li>• Tap numbers to enter OTP</li>
            <li>• OTP expires in 15 minutes</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default OTPVerification;
