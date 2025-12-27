import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  IndianRupee,
  Pill,
  AlertTriangle,
  Shield,
  ArrowRight,
  TrendingUp,
  FileCheck,
  Filter,
  Activity,
  CreditCard,
  Clock
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast, ToastContainer } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [medicineStats, setMedicineStats] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [dischargedPatients, setDischargedPatients] = useState([]);
  const [dateFilter, setDateFilter] = useState('today'); // today, week, month, year
  const [loading, setLoading] = useState(true);
  const { toasts, addToast, removeToast } = useToast();

  // Memoize date range calculation
  const dateRange = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch(dateFilter) {
      case 'today':
        return { start: today, end: new Date(today.getTime() + 24 * 60 * 60 * 1000) };
      case 'week':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return { start: weekAgo, end: new Date() };
      case 'month':
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        return { start: monthAgo, end: new Date() };
      case 'year':
        const yearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
        return { start: yearAgo, end: new Date() };
      default:
        return { start: today, end: new Date(today.getTime() + 24 * 60 * 60 * 1000) };
    }
  }, [dateFilter]);

  // Filter discharged patients by date range
  const filteredDischargedPatients = useMemo(() => {
    const { start, end } = dateRange;
    return dischargedPatients.filter(report => {
      const dischargeDate = new Date(report.dischargeDate);
      return dischargeDate >= start && dischargeDate <= end;
    });
  }, [dischargedPatients, dateRange]);

  // Calculate discharge summary stats
  const dischargeSummary = useMemo(() => {
    const totalCount = filteredDischargedPatients.length;
    const totalRevenue = filteredDischargedPatients.reduce((sum, report) => sum + (report.billing?.totalBill || 0), 0);
    const amountCollected = filteredDischargedPatients.reduce((sum, report) => sum + (report.billing?.amountPaid || 0), 0);
    const pendingAmount = totalRevenue - amountCollected;
    
    return {
      totalCount,
      totalRevenue,
      amountCollected,
      pendingAmount
    };
  }, [filteredDischargedPatients]);

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch admin stats
      const statsResponse = await api.get('/admin/dashboard-stats');
      setStats(statsResponse.data);

      // Fetch today's medicine revenue stats
      try {
        const medicineResponse = await api.get('/store/daily-medicine-revenue', {
          params: { period: 'today' }
        });
        setMedicineStats(medicineResponse);
      } catch (error) {
        // Set empty medicine stats if no data available
        setMedicineStats({ 
          summary: { 
            totalBills: 0, 
            totalRevenue: 0, 
            totalPaid: 0, 
            totalDue: 0 
          },
          paymentStatus: { paid: 0, partial: 0, unpaid: 0 }
        });
      }

      // Fetch users list
      const usersResponse = await api.get('/admin/users');
      setUserStats({
        total: usersResponse.data.length,
        byRole: usersResponse.data.reduce((acc, user) => {
          acc[user.role] = (acc[user.role] || 0) + 1;
          return acc;
        }, {})
      });

      // Fetch discharged patients (all records for proper filtering)
      try {
        const dischargedResponse = await api.get('/discharge/reports?limit=1000');
        if (dischargedResponse && dischargedResponse.reports) {
          setDischargedPatients(dischargedResponse.reports);
        }
      } catch (error) {
        console.error('Error fetching discharged patients:', error);
        setDischargedPatients([]);
      }

    } catch (error) {
      // ============================================
      // ONLY SHOW ERROR FOR ACTUAL FAILURES
      // ============================================
      console.error('Error fetching dashboard data:', error);
      
      // Ignore rate limiting and "Too many requests" errors
      if (error.message?.includes('Too many requests')) {
        return;
      }
      
      // Check if it's an actual API error (not just empty data)
      if (error.response) {
        // API responded with error status (4xx, 5xx)
        const status = error.response.status;
        if (status === 403) {
          addToast('Access Denied: You do not have permission to view this data', 'error');
        } else if (status === 401) {
          addToast('Session expired. Please login again.', 'error');
        } else if (status >= 500) {
          addToast('Server error. Please try again later.', 'error');
        } else {
          addToast(`Failed to load dashboard data (${status})`, 'error');
        }
      } else if (error.request) {
        // Request made but no response (network error)
        addToast('Network error. Please check your connection.', 'error');
      } else {
        // Something else went wrong
        addToast('Failed to load dashboard data', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'decimal',
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading admin dashboard..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-10 h-10 text-blue-600" />
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
            Admin Dashboard
          </h1>
        </div>
        <p className="text-gray-600">
          Executive overview of pharmacy operations
        </p>
      </div>

      {/* Critical Alerts */}
      {(stats?.activeAlerts > 0 || stats?.suspendedStaff > 0) && (
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-8">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-bold text-red-900 mb-2">Attention Required</h3>
              <div className="space-y-2 text-red-800">
                {stats?.activeAlerts > 0 && (
                  <p>• <strong>{stats.activeAlerts}</strong> unverified deliveries pending</p>
                )}
                {stats?.suspendedStaff > 0 && (
                  <p>• <strong>{stats.suspendedStaff}</strong> staff members suspended</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Medicine Sales Statistics Card */}
        <Link
          to="/admin/medicine-sales"
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white hover:shadow-xl transition-all hover:scale-[1.02]"
        >
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Pill className="w-8 h-8" />
                <h2 className="text-2xl font-bold">Medicine Sales Overview</h2>
              </div>
              <p className="text-purple-100">Revenue analytics & insights</p>
            </div>
            <ArrowRight className="w-6 h-6 opacity-80" />
          </div>
          
          {/* Quick Stats Preview */}
          <div className="space-y-3">
            <div className="bg-white/20 rounded-lg p-4 backdrop-blur-sm">
              <p className="text-purple-100 text-sm mb-1 flex items-center gap-2">
                <IndianRupee className="w-4 h-4" />
                Today's Revenue
              </p>
              <p className="text-3xl font-bold">
                ₹{formatCurrency(medicineStats?.summary?.totalRevenue || 0)}
              </p>
              <p className="text-purple-100 text-sm mt-1">
                {medicineStats?.summary?.totalBills || 0} medicine bills
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-green-500/30 rounded-lg p-3 backdrop-blur-sm border border-green-300/30">
                <p className="text-purple-100 text-xs mb-1 flex items-center gap-1">
                  <CreditCard className="w-3 h-3" />
                  Paid Amount
                </p>
                <p className="text-xl font-bold">₹{formatCurrency(medicineStats?.summary?.totalPaid || 0)}</p>
              </div>
              <div className="bg-red-500/30 rounded-lg p-3 backdrop-blur-sm border border-red-300/30">
                <p className="text-purple-100 text-xs mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Due Amount
                </p>
                <p className="text-xl font-bold">₹{formatCurrency(medicineStats?.summary?.totalDue || 0)}</p>
              </div>
            </div>

            {/* View Details Button */}
            <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
              <div className="flex items-center justify-center gap-2 text-white font-medium">
                <span>Click to view detailed statistics</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </Link>

        {/* User Management Card */}
        <Link
          to="/users"
          className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-8 text-white hover:shadow-xl transition-all hover:scale-[1.02]"
        >
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-8 h-8" />
                <h2 className="text-2xl font-bold">User Management</h2>
              </div>
              <p className="text-blue-100">Manage staff & credentials</p>
            </div>
            <ArrowRight className="w-6 h-6 opacity-80" />
          </div>
          
          <div className="space-y-4">
            <div className="bg-white/20 rounded-lg p-4 backdrop-blur-sm">
              <p className="text-blue-100 text-sm mb-1">Total Users</p>
              <p className="text-3xl font-bold">{userStats?.total || 0}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                <p className="text-blue-100 text-xs mb-1">Doctors</p>
                <p className="text-xl font-bold">{userStats?.byRole?.doctor || 0}</p>
              </div>
              <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                <p className="text-blue-100 text-xs mb-1">Staff</p>
                <p className="text-xl font-bold">{userStats?.byRole?.staff || 0}</p>
              </div>
              <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                <p className="text-blue-100 text-xs mb-1">Store</p>
                <p className="text-xl font-bold">{userStats?.byRole?.store || 0}</p>
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Quick Stats Summary */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          System Overview
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-1">Today's Deliveries</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.todayStats?.verified || 0}</p>
            <p className="text-xs text-gray-500 mt-1">{stats?.todayStats?.pending || 0} pending</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-1">Active Alerts</p>
            <p className="text-2xl font-bold text-red-600">{stats?.activeAlerts || 0}</p>
            <p className="text-xs text-gray-500 mt-1">Need attention</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-1">Recent Stock</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.recentUnverified || 0}</p>
            <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-1">Suspended Staff</p>
            <p className="text-2xl font-bold text-yellow-600">{stats?.suspendedStaff || 0}</p>
            <p className="text-xs text-gray-500 mt-1">
              {stats?.suspendedStaff > 0 ? 'Action needed' : 'All active'}
            </p>
          </div>
        </div>
      </div>

      {/* Discharged Patients Overview Section */}
      <div className="mt-8">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileCheck className="w-8 h-8 text-green-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Discharged Patients Overview</h2>
                <p className="text-gray-600 text-sm">Complete hospital revenue and discharge transparency</p>
              </div>
            </div>
            <Link
              to="/discharged-patients"
              className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-2 text-sm"
            >
              View Full Report
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Date Filter */}
        <div className="mb-6 bg-white rounded-lg shadow-sm p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <Filter size={20} className="text-gray-600" />
            <label className="text-sm font-medium text-gray-700">Filter by Date:</label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm font-medium"
            >
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 1 Month</option>
              <option value="year">Last 1 Year</option>
            </select>
            <span className="text-sm text-gray-500 ml-2">
              Showing {filteredDischargedPatients.length} of {dischargedPatients.length} records
            </span>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {/* Total Discharged Patients */}
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-3">
              <FileCheck className="w-10 h-10 opacity-80" />
              <Activity className="w-6 h-6 opacity-60" />
            </div>
            <p className="text-blue-100 text-sm font-medium mb-1">Total Discharged</p>
            <p className="text-4xl font-bold mb-1">{dischargeSummary.totalCount}</p>
            <p className="text-blue-100 text-xs">
              {dateFilter === 'today' ? 'Today' : dateFilter === 'week' ? 'Last 7 days' : dateFilter === 'month' ? 'Last 30 days' : 'Last year'}
            </p>
          </div>

          {/* Total Revenue */}
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-3">
              <IndianRupee className="w-10 h-10 opacity-80" />
              <TrendingUp className="w-6 h-6 opacity-60" />
            </div>
            <p className="text-green-100 text-sm font-medium mb-1">Total Revenue</p>
            <p className="text-4xl font-bold mb-1">₹{formatCurrency(dischargeSummary.totalRevenue)}</p>
            <p className="text-green-100 text-xs">Generated from discharges</p>
          </div>

          {/* Amount Collected */}
          <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-3">
              <IndianRupee className="w-10 h-10 opacity-80" />
              <FileCheck className="w-6 h-6 opacity-60" />
            </div>
            <p className="text-indigo-100 text-sm font-medium mb-1">Amount Collected</p>
            <p className="text-4xl font-bold mb-1">₹{formatCurrency(dischargeSummary.amountCollected)}</p>
            <p className="text-indigo-100 text-xs">Payment received</p>
          </div>

          {/* Pending Amount */}
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-3">
              <AlertTriangle className="w-10 h-10 opacity-80" />
              <IndianRupee className="w-6 h-6 opacity-60" />
            </div>
            <p className="text-orange-100 text-sm font-medium mb-1">Pending Amount</p>
            <p className="text-4xl font-bold mb-1">₹{formatCurrency(dischargeSummary.pendingAmount)}</p>
            <p className="text-orange-100 text-xs">Outstanding dues</p>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          to="/inventory"
          className="bg-white rounded-lg border-2 border-gray-200 p-4 hover:border-blue-400 hover:shadow-md transition-all text-center"
        >
          <p className="text-gray-700 font-medium">Inventory</p>
        </Link>
        <Link
          to="/audit-trail"
          className="bg-white rounded-lg border-2 border-gray-200 p-4 hover:border-blue-400 hover:shadow-md transition-all text-center"
        >
          <p className="text-gray-700 font-medium">Audit Trail</p>
        </Link>
        <Link
          to="/verify"
          className="bg-white rounded-lg border-2 border-gray-200 p-4 hover:border-blue-400 hover:shadow-md transition-all text-center"
        >
          <p className="text-gray-700 font-medium">Verify Deliveries</p>
        </Link>
        <Link
          to="/scan"
          className="bg-white rounded-lg border-2 border-gray-200 p-4 hover:border-blue-400 hover:shadow-md transition-all text-center"
        >
          <p className="text-gray-700 font-medium">Scan Barcode</p>
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;
