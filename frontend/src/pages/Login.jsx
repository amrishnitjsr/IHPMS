import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, User, Lock, AlertCircle, Shield, UserCircle, Package, Stethoscope, Eye, EyeOff } from 'lucide-react';
import { authAPI, tokenUtils } from '../utils/api';

const Login = () => {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRoleConfirm, setShowRoleConfirm] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  const roleConfig = {
    admin: {
      icon: Shield,
      label: 'Admin',
      color: 'red',
      description: 'Full system access with user management',
      dashboard: '/admin'
    },
    doctor: {
      icon: Stethoscope,
      label: 'Doctor',
      color: 'blue',
      description: 'Manage patients and prescriptions',
      dashboard: '/'
    },
    staff: {
      icon: UserCircle,
      label: 'Hospital Staff',
      color: 'green',
      description: 'Patient admission and discharge management',
      dashboard: '/staff-dashboard'
    },
    store: {
      icon: Package,
      label: 'Store Manager',
      color: 'purple',
      description: 'Manage inventory and stock',
      dashboard: '/store'
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!credentials.username || !credentials.password) {
      setError('Please enter both username and password');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const response = await authAPI.login(credentials);
      
      // Save token and user data
      tokenUtils.setToken(response.token);
      tokenUtils.setUser(response.user);
      
      // Show role confirmation screen
      setUserInfo(response.user);
      setShowRoleConfirm(true);
      
    } catch (err) {
      setError(err.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleContinueToDashboard = () => {
    const role = userInfo.role;
    const dashboard = roleConfig[role]?.dashboard || '/';
    navigate(dashboard);
  };

  if (showRoleConfirm && userInfo) {
    const roleInfo = roleConfig[userInfo.role] || roleConfig.staff;
    const RoleIcon = roleInfo.icon;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-6">
              <div className={`inline-flex items-center justify-center w-20 h-20 bg-${roleInfo.color}-100 rounded-full mb-4`}>
                <RoleIcon className={`w-10 h-10 text-${roleInfo.color}-600`} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Welcome, {userInfo.firstName || userInfo.name}!
              </h2>
              <div className={`inline-block px-4 py-2 rounded-full bg-${roleInfo.color}-100 mb-4`}>
                <span className={`text-${roleInfo.color}-800 font-semibold`}>
                  {roleInfo.label}
                </span>
              </div>
              <p className="text-gray-600 mb-6">
                {roleInfo.description}
              </p>
            </div>

            <div className="space-y-4">
              <button
                onClick={handleContinueToDashboard}
                className={`w-full bg-${roleInfo.color}-600 hover:bg-${roleInfo.color}-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center`}
              >
                <LogIn className="w-5 h-5 mr-2" />
                Continue to Dashboard
              </button>
              
              <button
                onClick={() => {
                  tokenUtils.removeToken();
                  tokenUtils.removeUser();
                  setShowRoleConfirm(false);
                  setUserInfo(null);
                  setCredentials({ username: '', password: '' });
                }}
                className="w-full border border-gray-300 text-gray-700 font-semibold py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
            <LogIn className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome Back
          </h1>
          <p className="text-gray-600">
            Integrated Hospital Pharmacy Management System
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username Field */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={credentials.username}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your username"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={credentials.password}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                <AlertCircle className="h-5 w-5 text-red-600 mr-3 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5 mr-2" />
                  Sign In
                </>
              )}
            </button>

            {/* Admin Account Recovery Link */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => navigate('/admin/account-recovery')}
                className="text-red-600 hover:text-red-700 font-medium text-sm flex items-center justify-center gap-2 mx-auto transition-colors"
              >
                <Shield size={16} />
                Admin Account Recovery / Forgot Password
              </button>
              <p className="text-xs text-gray-500 mt-2">
                For hospital owner only
              </p>
            </div>
          </form>

          {/* Additional Info */}
          <div className="mt-6 text-center text-sm text-gray-600">
            <p>
              Contact your system administrator to create an account
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-gray-500">
          <p>© 2025 IHPMS. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
