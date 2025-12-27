import React, { useState, useEffect } from 'react';
import {
  Pill,
  IndianRupee,
  CreditCard,
  Clock,
  Calendar,
  TrendingUp,
  FileText,
  Users,
  ArrowLeft,
  Download
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast, ToastContainer } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';

const MedicineSalesStats = () => {
  const [medicineStats, setMedicineStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('today');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    fetchMedicineStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriod]);

  const fetchMedicineStats = async () => {
    try {
      setLoading(true);
      let params = {};
      
      if (selectedPeriod === 'custom') {
        if (customStartDate && customEndDate) {
          params = { startDate: customStartDate, endDate: customEndDate };
        } else {
          setLoading(false);
          return;
        }
      } else {
        params = { period: selectedPeriod };
      }

      const response = await api.get('/store/daily-medicine-revenue', { params });
      setMedicineStats(response);
    } catch (error) {
      console.error('Error fetching medicine stats:', error);
      addToast('Failed to load medicine sales statistics', 'error');
      setMedicineStats({ 
        summary: { 
          totalBills: 0, 
          totalRevenue: 0, 
          totalPaid: 0, 
          totalDue: 0,
          totalDiscount: 0
        },
        paymentStatus: { paid: 0, partial: 0, unpaid: 0 },
        issueTypes: { admitted: 0, postDischarge: 0, pharmacy: 0, walkIn: 0 }
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
  };

  const handleCustomDateSubmit = () => {
    if (customStartDate && customEndDate) {
      setSelectedPeriod('custom');
      fetchMedicineStats();
    } else {
      addToast('Please select both start and end dates', 'error');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'decimal',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const getPeriodLabel = () => {
    if (selectedPeriod === 'today') return "Today's";
    if (selectedPeriod === 'last7days') return 'Last 7 Days';
    if (selectedPeriod === 'last30days') return 'Last 30 Days';
    if (selectedPeriod === 'custom' && customStartDate && customEndDate) {
      return `${customStartDate} to ${customEndDate}`;
    }
    return '';
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading medicine sales statistics..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Header */}
      <div className="mb-6">
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Admin Dashboard
        </Link>
        
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-3 rounded-xl">
            <Pill className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Medicine Sales Statistics
            </h1>
            <p className="text-gray-600">
              Detailed analytics and revenue insights
            </p>
          </div>
        </div>
      </div>

      {/* Date Filter Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-purple-600" />
          <h2 className="text-xl font-bold text-gray-900">Select Time Period</h2>
        </div>
        
        <div className="flex gap-3 flex-wrap mb-4">
          <button
            onClick={() => handlePeriodChange('today')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              selectedPeriod === 'today'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => handlePeriodChange('last7days')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              selectedPeriod === 'last7days'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => handlePeriodChange('last30days')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              selectedPeriod === 'last30days'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => setSelectedPeriod('custom')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              selectedPeriod === 'custom'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Custom Range
          </button>
        </div>

        {/* Custom Date Range */}
        {selectedPeriod === 'custom' && (
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Start Date</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">End Date</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleCustomDateSubmit}
                  className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-purple-700 transition-colors"
                >
                  Apply Range
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Period Display */}
        <div className="mt-4 text-center">
          <p className="text-sm text-gray-600">Showing data for:</p>
          <p className="text-lg font-bold text-purple-600">{getPeriodLabel()}</p>
        </div>
      </div>

      {/* Main Revenue Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {/* Total Revenue */}
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <IndianRupee className="w-8 h-8" />
            <h3 className="text-lg font-semibold">Total Revenue</h3>
          </div>
          <p className="text-4xl font-bold mb-2">
            ₹{formatCurrency(medicineStats?.summary?.totalRevenue)}
          </p>
          <p className="text-green-100 text-sm">
            From {medicineStats?.summary?.totalBills || 0} medicine bills
          </p>
        </div>

        {/* Total Bills */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <FileText className="w-8 h-8" />
            <h3 className="text-lg font-semibold">Total Bills</h3>
          </div>
          <p className="text-4xl font-bold mb-2">
            {medicineStats?.summary?.totalBills || 0}
          </p>
          <p className="text-blue-100 text-sm">
            Medicine transactions recorded
          </p>
        </div>

        {/* Paid Amount */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <CreditCard className="w-8 h-8" />
            <h3 className="text-lg font-semibold">Paid Amount</h3>
          </div>
          <p className="text-4xl font-bold mb-2">
            ₹{formatCurrency(medicineStats?.summary?.totalPaid)}
          </p>
          <p className="text-emerald-100 text-sm">
            Successfully collected
          </p>
        </div>

        {/* Due Amount */}
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <Clock className="w-8 h-8" />
            <h3 className="text-lg font-semibold">Due Amount</h3>
          </div>
          <p className="text-4xl font-bold mb-2">
            ₹{formatCurrency(medicineStats?.summary?.totalDue)}
          </p>
          <p className="text-red-100 text-sm">
            Pending collection
          </p>
        </div>
      </div>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Payment Status Breakdown */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-900">Payment Status Breakdown</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-xl">
                    {medicineStats?.paymentStatus?.paid || 0}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Fully Paid Bills</p>
                  <p className="text-sm text-gray-600">Complete payment received</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-xl">
                    {medicineStats?.paymentStatus?.partial || 0}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Partially Paid Bills</p>
                  <p className="text-sm text-gray-600">Pending remaining amount</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-xl">
                    {medicineStats?.paymentStatus?.unpaid || 0}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Unpaid Bills</p>
                  <p className="text-sm text-gray-600">Payment not yet received</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Issue Type Breakdown */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-900">Issue Type Distribution</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div>
                <p className="font-semibold text-gray-900">Admitted Patients</p>
                <p className="text-sm text-gray-600">Medicines issued to admitted patients</p>
              </div>
              <div className="text-3xl font-bold text-blue-600">
                {medicineStats?.issueTypes?.admitted || 0}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div>
                <p className="font-semibold text-gray-900">Post-Discharge</p>
                <p className="text-sm text-gray-600">Medicines after patient discharge</p>
              </div>
              <div className="text-3xl font-bold text-purple-600">
                {medicineStats?.issueTypes?.postDischarge || 0}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-lg border border-indigo-200">
              <div>
                <p className="font-semibold text-gray-900">Pharmacy Counter</p>
                <p className="text-sm text-gray-600">Direct pharmacy sales</p>
              </div>
              <div className="text-3xl font-bold text-indigo-600">
                {medicineStats?.issueTypes?.pharmacy || 0}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-teal-50 rounded-lg border border-teal-200">
              <div>
                <p className="font-semibold text-gray-900">Walk-in Patients</p>
                <p className="text-sm text-gray-600">Non-registered walk-in sales</p>
              </div>
              <div className="text-3xl font-bold text-teal-600">
                {medicineStats?.issueTypes?.walkIn || 0}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Statistics */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Additional Metrics</h2>
          <button className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-2">Total Discount Given</p>
            <p className="text-3xl font-bold text-gray-900">
              ₹{formatCurrency(medicineStats?.summary?.totalDiscount)}
            </p>
          </div>
          
          <div className="text-center p-6 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-2">Collection Rate</p>
            <p className="text-3xl font-bold text-gray-900">
              {medicineStats?.summary?.totalRevenue > 0
                ? Math.round((medicineStats?.summary?.totalPaid / medicineStats?.summary?.totalRevenue) * 100)
                : 0}%
            </p>
          </div>
          
          <div className="text-center p-6 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm mb-2">Average Bill Value</p>
            <p className="text-3xl font-bold text-gray-900">
              ₹{formatCurrency(
                medicineStats?.summary?.totalBills > 0
                  ? medicineStats?.summary?.totalRevenue / medicineStats?.summary?.totalBills
                  : 0
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicineSalesStats;
