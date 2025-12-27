import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Eye,
  FileText,
  Printer,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  XCircle,
  Receipt,
  Package,
  Calendar
} from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';
import api from '../utils/api';

const MedicineIssuedRecords = React.memo(({ toast, onClose, cache, onCacheUpdate }) => {
  // State management - Initialize from cache if available
  const [issuedRecords, setIssuedRecords] = useState(cache?.records || []);
  const [loading, setLoading] = useState(!cache?.initialized);
  const [searchTerm, setSearchTerm] = useState(cache?.searchTerm || '');
  const [filters, setFilters] = useState(cache?.filters || {
    paymentStatus: 'all',
    issueType: 'all',
    dateFilter: 'today'
  });
  const [customDateRange, setCustomDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [pagination, setPagination] = useState(cache?.pagination || {
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    limit: 10
  });
  
  // Detail view state
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  
  // Refs
  const printRef = useRef();

  // Fetch medicine issued records
  const fetchMedicineRecords = useCallback(async (page = 1, search = '', currentFilters = filters) => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search: search.trim(),
        paymentStatus: currentFilters.paymentStatus,
        issueType: currentFilters.issueType,
        sortBy: 'issueDate',
        sortOrder: 'desc'
      });
      
      // Add date filter parameters
      if (currentFilters.dateFilter === 'custom' && customDateRange.startDate && customDateRange.endDate) {
        params.append('startDate', customDateRange.startDate);
        params.append('endDate', customDateRange.endDate);
      } else if (currentFilters.dateFilter && currentFilters.dateFilter !== 'all') {
        params.append('period', currentFilters.dateFilter);
      }
      
      const response = await api.get(`/store/all-medicine-issues?${params}`);
      
      const records = response.data || [];
      const newPagination = {
        currentPage: response.currentPage || 1,
        totalPages: response.totalPages || 1,
        totalCount: response.totalCount || 0,
        limit: 10
      };
      
      setIssuedRecords(records);
      setPagination(newPagination);
      
      // Update cache in parent component
      if (onCacheUpdate) {
        onCacheUpdate({
          records,
          pagination: newPagination,
          filters: currentFilters,
          searchTerm: search,
          initialized: true
        });
      }
      
    } catch (error) {
      console.error('Error fetching medicine records:', error);
      toast?.addToast?.(error.response?.data?.error || 'Failed to fetch medicine records', 'error');
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, filters, toast, onCacheUpdate, customDateRange]);

  // Initial load - only fetch if not already initialized from cache
  useEffect(() => {
    if (!cache?.initialized) {
      fetchMedicineRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Search debounce - skip if cache just loaded with same search term
  useEffect(() => {
    // Skip initial debounced call if we just loaded from cache with same search
    if (cache?.initialized && cache?.searchTerm === searchTerm && issuedRecords.length > 0) {
      return;
    }
    
    const timer = setTimeout(() => {
      fetchMedicineRecords(1, searchTerm, filters);
    }, 300);
    
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Handle filter changes
  const handleFilterChange = useCallback((filterType, value) => {
    const newFilters = { ...filters, [filterType]: value };
    setFilters(newFilters);
    fetchMedicineRecords(1, searchTerm, newFilters);
  }, [filters, searchTerm, fetchMedicineRecords]);

  // Handle pagination
  const handlePageChange = useCallback((newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      fetchMedicineRecords(newPage, searchTerm, filters);
    }
  }, [pagination.totalPages, searchTerm, filters, fetchMedicineRecords]);

  // Fetch detailed record
  const fetchDetailedRecord = useCallback(async (issueId) => {
    try {
      setLoadingDetail(true);
      const response = await api.get(`/store/medicine-issue/${issueId}`);
      setSelectedRecord(response.data);
      setShowDetailModal(true);
    } catch (error) {
      console.error('Error fetching detailed record:', error);
      toast?.addToast?.(error.response?.data?.error || 'Failed to fetch detailed record', 'error');
    } finally {
      setLoadingDetail(false);
    }
  }, [toast]);

  // Handle view bill
  const handleViewBill = useCallback((record) => {
    fetchDetailedRecord(record._id);
  }, [fetchDetailedRecord]);

  // Format currency
  const formatCurrency = useCallback((amount) => {
    return new Intl.NumberFormat('en-IN').format(amount || 0);
  }, []);

  // Format date
  const formatDate = useCallback((date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  // Get payment status badge
  const getPaymentStatusBadge = (status) => {
    const statusConfig = {
      paid: { bg: 'bg-green-100', text: 'text-green-800', icon: CheckCircle },
      partial: { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: AlertCircle },
      unpaid: { bg: 'bg-red-100', text: 'text-red-800', icon: XCircle }
    };
    
    const safeStatus = status || 'unpaid';
    const config = statusConfig[safeStatus] || statusConfig.unpaid;
    const Icon = config.icon;
    
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text}`}>
        <Icon className="w-3 h-3" />
        {safeStatus.toUpperCase()}
      </span>
    );
  };

  // Get issue type badge
  const getIssueTypeBadge = (type) => {
    const typeConfig = {
      admitted: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Admitted' },
      'post-discharge': { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Post-Discharge' },
      'pharmacy-only': { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Pharmacy Only' },
      'walk-in': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Walk-in' }
    };
    
    const config = typeConfig[type] || typeConfig['pharmacy-only'];
    
    return (
      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  // Print bill
  const handlePrintBill = () => {
    const printWindow = window.open('', '_blank');
    const printContent = printRef.current?.innerHTML || '';
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Medicine Bill - ${selectedRecord?.receiptNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .receipt-container { max-width: 600px; margin: 0 auto; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            .detail-row { display: flex; justify-content: space-between; margin: 5px 0; }
            .medicine-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .medicine-table th, .medicine-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .medicine-table th { background-color: #f5f5f5; }
            .billing-summary { background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-purple-600" />
            Medicine Issued Records
          </h2>
          <div className="text-sm text-gray-600">
            {pagination.totalCount} total records
          </div>
        </div>
        <p className="text-gray-600 mt-1">Search and view all medicine issuing history</p>
      </div>

      {/* Date Filter */}
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-white">
        <div className="flex items-center gap-3 mb-3">
          <Calendar className="w-5 h-5 text-purple-600" />
          <h3 className="font-semibold text-gray-900">Select Time Period</h3>
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            onClick={() => handleFilterChange('dateFilter', 'today')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filters.dateFilter === 'today'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => handleFilterChange('dateFilter', 'last7days')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filters.dateFilter === 'last7days'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => handleFilterChange('dateFilter', 'last30days')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filters.dateFilter === 'last30days'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => handleFilterChange('dateFilter', 'custom')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filters.dateFilter === 'custom'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Custom Range
          </button>
          <button
            onClick={() => handleFilterChange('dateFilter', 'all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filters.dateFilter === 'all'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            All Time
          </button>
        </div>
        
        {/* Custom Date Range Inputs */}
        {filters.dateFilter === 'custom' && (
          <div className="flex gap-3 items-center">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={customDateRange.startDate}
                onChange={(e) => setCustomDateRange({ ...customDateRange, startDate: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={customDateRange.endDate}
                onChange={(e) => setCustomDateRange({ ...customDateRange, endDate: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => fetchMedicineRecords(1, searchTerm, filters)}
              disabled={!customDateRange.startDate || !customDateRange.endDate}
              className="mt-6 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              Apply
            </button>
          </div>
        )}
        
        <div className="text-center mt-3">
          <p className="text-sm text-gray-600">
            Showing data for: <span className="font-semibold text-purple-600">
              {filters.dateFilter === 'today' ? "Today's" :
               filters.dateFilter === 'last7days' ? 'Last 7 Days' :
               filters.dateFilter === 'last30days' ? 'Last 30 Days' :
               filters.dateFilter === 'custom' ? 'Custom Range' :
               'All Time'}
            </span>
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="p-6 border-b border-gray-200 bg-gray-50">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Patient ID, Name, or Receipt Number..."
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Payment Status Filter */}
          <div className="relative">
            <select
              value={filters.paymentStatus}
              onChange={(e) => handleFilterChange('paymentStatus', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
            >
              <option value="all">All Payment Status</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>

          {/* Issue Type Filter */}
          <div className="relative">
            <select
              value={filters.issueType}
              onChange={(e) => handleFilterChange('issueType', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
            >
              <option value="all">All Issue Types</option>
              <option value="admitted">Admitted</option>
              <option value="post-discharge">Post-Discharge</option>
              <option value="pharmacy-only">Pharmacy Only</option>
              <option value="walk-in">Walk-in</option>
            </select>
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="p-12 text-center">
            <LoadingSpinner />
            <p className="text-gray-600 mt-4">Loading medicine records...</p>
          </div>
        ) : issuedRecords.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Records Found</h3>
            <p className="text-gray-600">
              {searchTerm || filters.paymentStatus !== 'all' || filters.issueType !== 'all'
                ? 'No records match your search criteria'
                : 'No medicine records available'
              }
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Receipt / Bill
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Patient Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Issue Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Amount (₹)
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Payment
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {issuedRecords.map((record) => (
                <tr key={record._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {record.receiptNumber}
                      </div>
                      <div className="text-xs text-gray-500">
                        Bill: {record.billNumber}
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {record.patientName}
                      </div>
                      <div className="text-xs text-gray-500">
                        ID: {record.patientId}
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {formatDate(record.issueDate)}
                  </td>
                  
                  <td className="px-6 py-4">
                    {getIssueTypeBadge(record.issueType)}
                  </td>
                  
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      <div className="font-semibold text-gray-900">
                        ₹{formatCurrency(record.finalAmount)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {record.medicineCount} medicine(s)
                      </div>
                      {record.dueAmount > 0 && (
                        <div className="text-xs text-red-600 font-medium">
                          Due: ₹{formatCurrency(record.dueAmount)}
                        </div>
                      )}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4">
                    {getPaymentStatusBadge(record.paymentStatus)}
                    <div className="text-xs text-gray-500 mt-1 uppercase">
                      {record.paymentMode}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleViewBill(record)}
                      disabled={loadingDetail}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium rounded-md transition-colors disabled:opacity-50"
                    >
                      <Eye className="w-3 h-3" />
                      View Bill
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!loading && issuedRecords.length > 0 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Showing {((pagination.currentPage - 1) * pagination.limit) + 1} to {Math.min(pagination.currentPage * pagination.limit, pagination.totalCount)} of {pagination.totalCount} records
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              className="inline-flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            
            <div className="text-sm text-gray-600">
              Page {pagination.currentPage} of {pagination.totalPages}
            </div>
            
            <button
              onClick={() => handlePageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="inline-flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Detailed Record Modal */}
      {showDetailModal && selectedRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-purple-600" />
                  Medicine Bill Details
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={handlePrintBill}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    Print
                  </button>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>

            {/* Printable Content */}
            <div ref={printRef} className="p-6">
              {/* Bill Header */}
              <div className="text-center mb-6 pb-4 border-b-2 border-gray-300">
                <h1 className="text-2xl font-bold text-gray-900">IHPMS Hospital</h1>
                <p className="text-gray-600">Integrated Hospital & Pharmacy Management System</p>
                <div className="mt-2">
                  <span className="text-lg font-semibold text-purple-600">
                    MEDICINE BILL
                  </span>
                </div>
              </div>

              {/* Bill Info */}
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <h4 className="font-bold text-gray-900 mb-3">Bill Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Receipt Number:</span>
                      <span className="font-semibold">{selectedRecord.receiptNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bill Number:</span>
                      <span className="font-semibold">{selectedRecord.billNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Issue Date:</span>
                      <span className="font-semibold">{formatDate(selectedRecord.issueDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Issue Type:</span>
                      <span>{getIssueTypeBadge(selectedRecord.issueType)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Issued By:</span>
                      <span className="font-semibold">{selectedRecord.issuedBy}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-3">Patient Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Patient ID:</span>
                      <span className="font-semibold">{selectedRecord.patient.patientId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Name:</span>
                      <span className="font-semibold">{selectedRecord.patient.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Phone:</span>
                      <span className="font-semibold">{selectedRecord.patient.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Age / Gender:</span>
                      <span className="font-semibold">{selectedRecord.patient.age} / {selectedRecord.patient.gender}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Medicine Details */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-900 mb-3">Medicine Details</h4>
                <div className="overflow-x-auto">
                  <table className="medicine-table w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="border border-gray-300 px-4 py-2 text-left">Medicine Name</th>
                        <th className="border border-gray-300 px-4 py-2 text-left">Dosage</th>
                        <th className="border border-gray-300 px-4 py-2 text-center">Quantity</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Price/Unit (₹)</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedRecord.medicines.map((medicine, index) => (
                        <tr key={index}>
                          <td className="border border-gray-300 px-4 py-2 font-medium">
                            {medicine.medicineName}
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            {medicine.dosage || '-'}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            {medicine.quantity}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-right">
                            ₹{formatCurrency(medicine.price)}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-right font-semibold">
                            ₹{formatCurrency(medicine.totalPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Billing Summary */}
              <div className="billing-summary bg-gray-50 p-4 rounded-lg">
                <h4 className="font-bold text-gray-900 mb-3">Billing Summary</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-semibold">₹{formatCurrency(selectedRecord.billing.totalAmount)}</span>
                  </div>
                  
                  {selectedRecord.billing.discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount:</span>
                      <span className="font-semibold">- ₹{formatCurrency(selectedRecord.billing.discount)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Final Amount:</span>
                    <span>₹{formatCurrency(selectedRecord.billing.finalAmount)}</span>
                  </div>
                  
                  <div className="flex justify-between text-green-600">
                    <span>Amount Paid:</span>
                    <span className="font-semibold">₹{formatCurrency(selectedRecord.billing.amountPaid)}</span>
                  </div>
                  
                  {selectedRecord.billing.dueAmount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Due Amount:</span>
                      <span className="font-bold">₹{formatCurrency(selectedRecord.billing.dueAmount)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Mode:</span>
                    <span className="font-semibold uppercase">{selectedRecord.billing.paymentMode}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status:</span>
                    <span>{getPaymentStatusBadge(selectedRecord.billing.paymentStatus)}</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="footer text-center mt-6 pt-4 border-t border-gray-300 text-sm text-gray-600">
                <p>Thank you for choosing IHPMS Hospital</p>
                <p className="mt-1">For any queries, please contact the pharmacy department</p>
                <p className="mt-2 text-xs">This is a computer-generated bill</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

MedicineIssuedRecords.displayName = 'MedicineIssuedRecords';

export default MedicineIssuedRecords;