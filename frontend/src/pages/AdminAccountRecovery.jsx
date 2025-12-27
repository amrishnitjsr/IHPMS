import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Phone, Key, AlertCircle, CheckCircle, ArrowLeft, RefreshCw, Eye, EyeOff, Clock } from 'lucide-react';
import api from '../utils/api';

const AdminAccountRecovery = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Verify Identity, 2: OTP, 3: Create New Password
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(false);
  
  // Step 1: Identity Verification
  const [identityData, setIdentityData] = useState({
    verificationType: 'email', // email or mobile
    value: ''
  });
  
  // Step 2: OTP Verification
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [verificationToken, setVerificationToken] = useState('');
  
  // Step 3: New Password
  const [newPasswordData, setNewPasswordData] = useState({
    username: '',
    firstName: '',
    lastName: '',
    password: '',
    confirmPassword: '',
    email: '',
    phone: ''
  });

  // Countdown timer for resend OTP
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && otpSent) {
      setCanResend(true);
    }
  }, [countdown, otpSent]);

  // Start countdown when OTP is sent
  const startCountdown = () => {
    setCountdown(30);
    setCanResend(false);
  };

  // Step 1: Verify Identity
  const handleVerifyIdentity = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/admin/account-recovery/verify-identity', {
        verificationType: identityData.verificationType,
        value: identityData.value
      });

      if (response.success) {
        setSuccess(`OTP sent to your ${identityData.verificationType}`);
        setVerificationToken(response.verificationToken);
        setOtpSent(true);
        setStep(2);
        startCountdown(); // Start 30 second countdown
      }
    } catch (err) {
      setError(err.error || 'Identity verification failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (attempts >= 5) {
      setError('Maximum OTP attempts exceeded. Please request a new OTP.');
      setLoading(false);
      return;
    }

    try {
      const response = await api.post('/admin/account-recovery/verify-otp', {
        verificationToken,
        otp
      });

      if (response.success) {
        setSuccess('OTP verified successfully! Create your new admin account.');
        setStep(3);
      }
    } catch (err) {
      setAttempts(prev => prev + 1);
      setError(err.error || `Invalid OTP. Attempts remaining: ${5 - attempts - 1}`);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Create New Admin Account
  const handleCreateNewAccount = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!newPasswordData.username || !newPasswordData.firstName || !newPasswordData.lastName || 
        !newPasswordData.password || !newPasswordData.email || !newPasswordData.phone) {
      setError('All fields are required');
      return;
    }

    if (newPasswordData.password !== newPasswordData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPasswordData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/admin/account-recovery/recreate-account', {
        verificationToken,
        username: newPasswordData.username,
        firstName: newPasswordData.firstName,
        lastName: newPasswordData.lastName,
        password: newPasswordData.password,
        email: newPasswordData.email,
        phone: newPasswordData.phone
      });

      if (response.success) {
        setSuccess('Admin account recreated successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (err) {
      setError(err.error || 'Failed to create new account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    setError('');
    setLoading(true);
    setAttempts(0);

    try {
      const response = await api.post('/admin/account-recovery/verify-identity', {
        verificationType: identityData.verificationType,
        value: identityData.value
      });

      if (response.success) {
        setSuccess('New OTP sent successfully!');
        setVerificationToken(response.verificationToken);
        startCountdown(); // Restart 30 second countdown
        setOtp('');
      }
    } catch (err) {
      setError(err.error || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back to Login */}
        <button
          onClick={() => navigate('/login')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back to Login
        </button>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-600 to-orange-600 p-6 text-white">
            <div className="flex items-center justify-center mb-3">
              <div className="bg-white/20 p-3 rounded-full backdrop-blur-sm">
                <Shield size={32} />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-center">Admin Account Recovery</h1>
            <p className="text-red-100 text-center text-sm mt-2">
              Secure verification for hospital owner
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="bg-gray-50 px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <div className={`flex items-center gap-2 ${step >= 1 ? 'text-red-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-red-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
                  1
                </div>
                <span className="text-xs font-medium">Verify</span>
              </div>
              <div className={`flex-1 h-1 mx-2 ${step >= 2 ? 'bg-red-600' : 'bg-gray-300'}`}></div>
              <div className={`flex items-center gap-2 ${step >= 2 ? 'text-red-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-red-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
                  2
                </div>
                <span className="text-xs font-medium">OTP</span>
              </div>
              <div className={`flex-1 h-1 mx-2 ${step >= 3 ? 'bg-red-600' : 'bg-gray-300'}`}></div>
              <div className={`flex items-center gap-2 ${step >= 3 ? 'text-red-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-red-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
                  3
                </div>
                <span className="text-xs font-medium">Create</span>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Error Message */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-800 text-sm">{error}</p>
                </div>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-green-800 text-sm">{success}</p>
                </div>
              </div>
            )}

            {/* Step 1: Verify Identity */}
            {step === 1 && (
              <form onSubmit={handleVerifyIdentity} className="space-y-4">
                <div>
                  <p className="text-gray-700 text-sm mb-4">
                    Select verification method and enter your registered admin credentials.
                  </p>

                  {/* Verification Type Selection */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <button
                      type="button"
                      onClick={() => setIdentityData({ ...identityData, verificationType: 'email', value: '' })}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center gap-2 transition-all ${
                        identityData.verificationType === 'email'
                          ? 'border-red-600 bg-red-50 text-red-600'
                          : 'border-gray-300 hover:border-red-300'
                      }`}
                    >
                      <Mail size={24} />
                      <span className="text-sm font-medium">Email</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIdentityData({ ...identityData, verificationType: 'mobile', value: '' })}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center gap-2 transition-all ${
                        identityData.verificationType === 'mobile'
                          ? 'border-red-600 bg-red-50 text-red-600'
                          : 'border-gray-300 hover:border-red-300'
                      }`}
                    >
                      <Phone size={24} />
                      <span className="text-sm font-medium">Mobile</span>
                    </button>
                  </div>

                  {/* Input Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {identityData.verificationType === 'email' ? 'Admin Email Address' : 'Admin Mobile Number'}
                    </label>
                    <input
                      type={identityData.verificationType === 'email' ? 'email' : 'tel'}
                      value={identityData.value}
                      onChange={(e) => setIdentityData({ ...identityData, value: e.target.value })}
                      placeholder={identityData.verificationType === 'email' ? 'admin@hospital.com' : '+91 XXXXXXXXXX'}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !identityData.value}
                  className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-lg font-semibold hover:from-red-700 hover:to-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify & Send OTP
                      <Key size={20} />
                    </>
                  )}
                </button>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
                  <p className="text-yellow-800 text-xs">
                    <strong>Security Notice:</strong> Only the registered hospital owner can recover admin access. 
                    Unauthorized attempts will be logged and reported.
                  </p>
                </div>
              </form>
            )}

            {/* Step 2: Verify OTP */}
            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <div>
                  <p className="text-gray-700 text-sm mb-4">
                    Enter the 6-digit OTP sent to your {identityData.verificationType}.
                  </p>

                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    One-Time Password (OTP)
                  </label>
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-center text-2xl font-bold tracking-widest"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Attempts remaining: {5 - attempts} / 5
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6 || attempts >= 5}
                  className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-lg font-semibold hover:from-red-700 hover:to-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Verifying OTP...
                    </>
                  ) : (
                    <>
                      Verify OTP
                      <CheckCircle size={20} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={loading || !canResend}
                  className={`w-full py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    !canResend 
                      ? 'text-gray-400 cursor-not-allowed' 
                      : 'text-red-600 hover:text-red-700'
                  }`}
                >
                  {!canResend ? (
                    <>
                      <Clock size={16} />
                      <span>Resend OTP in {countdown}s</span>
                    </>
                  ) : (
                    'Didn\'t receive OTP? Resend'
                  )}
                </button>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-blue-800 text-xs">
                    <strong>Note:</strong> OTP is valid for 10 minutes only. After 5 failed attempts, 
                    you'll need to request a new OTP.
                  </p>
                </div>
              </form>
            )}

            {/* Step 3: Create New Admin Account */}
            {step === 3 && (
              <form onSubmit={handleCreateNewAccount} className="space-y-4">
                <div>
                  <p className="text-gray-700 text-sm mb-4">
                    Create your new admin account. Old credentials will be permanently deleted.
                  </p>

                  <div className="space-y-3">
                    {/* Username */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Username (User ID)
                      </label>
                      <input
                        type="text"
                        value={newPasswordData.username}
                        onChange={(e) => setNewPasswordData({ ...newPasswordData, username: e.target.value })}
                        placeholder="admin or unique ID"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    {/* First Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={newPasswordData.firstName}
                        onChange={(e) => setNewPasswordData({ ...newPasswordData, firstName: e.target.value })}
                        placeholder="Enter first name"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    {/* Last Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={newPasswordData.lastName}
                        onChange={(e) => setNewPasswordData({ ...newPasswordData, lastName: e.target.value })}
                        placeholder="Enter last name"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Admin Email
                      </label>
                      <input
                        type="email"
                        value={newPasswordData.email}
                        onChange={(e) => setNewPasswordData({ ...newPasswordData, email: e.target.value })}
                        placeholder="admin@hospital.com"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Admin Phone
                      </label>
                      <input
                        type="tel"
                        value={newPasswordData.phone}
                        onChange={(e) => setNewPasswordData({ ...newPasswordData, phone: e.target.value })}
                        placeholder="+91 XXXXXXXXXX"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    {/* Password */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={newPasswordData.password}
                          onChange={(e) => setNewPasswordData({ ...newPasswordData, password: e.target.value })}
                          placeholder="Min. 8 characters"
                          className="w-full px-4 py-2.5 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          value={newPasswordData.confirmPassword}
                          onChange={(e) => setNewPasswordData({ ...newPasswordData, confirmPassword: e.target.value })}
                          placeholder="Re-enter password"
                          className={`w-full px-4 py-2.5 pr-12 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent ${
                            newPasswordData.confirmPassword && newPasswordData.password === newPasswordData.confirmPassword
                              ? 'border-green-500 bg-green-50'
                              : 'border-gray-300'
                          }`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                      {newPasswordData.confirmPassword && newPasswordData.password === newPasswordData.confirmPassword && (
                        <p className="text-green-600 text-xs mt-1 flex items-center gap-1">
                          <CheckCircle size={14} />
                          Passwords match!
                        </p>
                      )}
                      {newPasswordData.confirmPassword && newPasswordData.password !== newPasswordData.confirmPassword && (
                        <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
                          <AlertCircle size={14} />
                          Passwords do not match
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-lg font-semibold hover:from-red-700 hover:to-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create New Admin Account
                      <Shield size={20} />
                    </>
                  )}
                </button>

                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800 text-xs">
                    <strong>⚠️ Warning:</strong> Creating a new admin account will permanently delete 
                    the old admin credentials. All existing admin sessions will be terminated.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-sm text-gray-600">
            Need help? Contact hospital IT support
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminAccountRecovery;
