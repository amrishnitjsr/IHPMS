import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Search, FileCheck, Printer, Calendar, User, IndianRupee, Filter } from 'lucide-react';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

const DischargedPatients = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dischargedPatients, setDischargedPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('today'); // today, week, month, year

  // Get user role to determine dashboard navigation
  const getUserRole = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.role || 'staff';
  };

  const handleBackToDashboard = () => {
    const role = getUserRole();
    if (role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/staff-dashboard');
    }
  };

  // Calculate date range based on filter
  const getDateRange = () => {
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
  };

  // Filter patients by date range
  const filteredByDate = useMemo(() => {
    const { start, end } = getDateRange();
    return dischargedPatients.filter(report => {
      const dischargeDate = new Date(report.dischargeDate);
      return dischargeDate >= start && dischargeDate <= end;
    });
  }, [dischargedPatients, dateFilter]);

  // Filter by search query
  const filteredPatients = useMemo(() => {
    if (!search.trim()) {
      return filteredByDate;
    }
    
    const searchLower = search.toLowerCase();
    return filteredByDate.filter(report => {
      const patientName = report.patientName?.toLowerCase() || report.patientId?.fullName?.toLowerCase() || '';
      const patientId = report.patientUHID?.toLowerCase() || report.patientId?.patientId?.toLowerCase() || '';
      const reportId = report.reportId?.toLowerCase() || '';
      const diagnosis = report.finalDiagnosis?.toLowerCase() || '';
      
      return patientName.includes(searchLower) || 
             patientId.includes(searchLower) || 
             reportId.includes(searchLower) ||
             diagnosis.includes(searchLower);
    });
  }, [search, filteredByDate]);

  // Calculate summary stats from filtered data
  const summaryStats = useMemo(() => {
    return {
      totalCount: filteredByDate.length,
      totalRevenue: filteredByDate.reduce((sum, report) => sum + (report.billing?.totalBill || 0), 0),
      amountCollected: filteredByDate.reduce((sum, report) => sum + (report.billing?.amountPaid || 0), 0)
    };
  }, [filteredByDate]);

  useEffect(() => {
    fetchDischargedPatients();
  }, []);

  const fetchDischargedPatients = async () => {
    setLoading(true);
    try {
      const data = await api.get('/discharge/reports?limit=1000');
      
      if (data && data.reports) {
        setDischargedPatients(data.reports);
      } else {
        setDischargedPatients([]);
      }
    } catch (error) {
      console.error('❌ Fetch error:', error);
      const msg = error.error || error.message || 'Failed to load patients';
      toast.error(msg);
      setDischargedPatients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewReport = (reportId) => {
    window.open(`/discharge/report/${reportId}`, '_blank');
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={handleBackToDashboard}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} className="mr-2" />
            Back to Dashboard
          </button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <FileCheck size={32} className="text-green-600" />
                Discharged Patients
              </h1>
              <p className="text-gray-600 mt-1">
                Showing {filteredByDate.length} of {dischargedPatients.length} total records
              </p>
            </div>
          </div>
        </div>

        {/* Summary Cards - AT TOP */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Discharged</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {summaryStats.totalCount}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {dateFilter === 'today' ? 'Today' : dateFilter === 'week' ? 'Last 7 days' : dateFilter === 'month' ? 'Last 30 days' : 'Last year'}
                </p>
              </div>
              <FileCheck size={40} className="text-blue-500 opacity-20" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Revenue</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  ₹{summaryStats.totalRevenue.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {dateFilter === 'today' ? 'Today' : dateFilter === 'week' ? 'Last 7 days' : dateFilter === 'month' ? 'Last 30 days' : 'Last year'}
                </p>
              </div>
              <IndianRupee size={40} className="text-green-500 opacity-20" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-indigo-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Amount Collected</p>
                <p className="text-3xl font-bold text-indigo-600 mt-2">
                  ₹{summaryStats.amountCollected.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {dateFilter === 'today' ? 'Today' : dateFilter === 'week' ? 'Last 7 days' : dateFilter === 'month' ? 'Last 30 days' : 'Last year'}
                </p>
              </div>
              <IndianRupee size={40} className="text-indigo-500 opacity-20" />
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Date Filter */}
            <div className="flex items-center gap-2">
              <Filter size={20} className="text-gray-400" />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 1 Month</option>
                <option value="year">Last 1 Year</option>
              </select>
            </div>

            {/* Search Bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by Report ID, Patient ID, Patient Name, or Diagnosis..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Patients Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {filteredPatients.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Report ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Doctor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Discharge Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Final Diagnosis
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Billing
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Payment Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPatients.map((report) => (
                    <tr key={report._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-blue-600">
                          {report.reportId || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <User size={16} className="text-gray-400 mr-2" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {report.patientName || report.patientId?.fullName || 'N/A'}
                            </div>
                            <div className="text-sm text-gray-500">
                              ID: {report.patientUHID || report.patientId?.patientId || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {report.doctorName || report.assignedDoctor?.name || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-900">
                          <Calendar size={16} className="text-gray-400 mr-2" />
                          {new Date(report.dischargeDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs truncate" title={report.finalDiagnosis}>
                          {report.finalDiagnosis || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <IndianRupee size={16} className="text-gray-400" />
                          <div>
                            <div className="text-sm font-semibold text-gray-900">
                              ₹{report.billing?.totalBill?.toLocaleString('en-IN') || '0'}
                            </div>
                            <div className="text-xs text-gray-500">
                              Paid: ₹{report.billing?.amountPaid?.toLocaleString('en-IN') || '0'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                          report.billing?.paymentStatus === 'Paid' 
                            ? 'bg-green-100 text-green-800'
                            : report.billing?.paymentStatus === 'Partial'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {report.billing?.paymentStatus || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleViewReport(report._id)}
                          className="inline-flex items-center px-3 py-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors"
                        >
                          <Printer size={16} className="mr-1" />
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <FileCheck size={48} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {search ? 'No matching records found' : dischargedPatients.length === 0 ? 'No discharged patients yet' : 'No records for selected date range'}
              </h3>
              <p className="text-gray-500">
                {search ? 'Try adjusting your search criteria' : dischargedPatients.length === 0 ? 'Discharged patient records will appear here' : 'Try selecting a different date filter'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DischargedPatients;
