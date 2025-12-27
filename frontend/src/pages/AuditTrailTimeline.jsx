import React, { useState, useEffect } from 'react';
import {
  Clock,
  Package,
  FileText,
  User,
  CheckCircle2,
  XCircle,
  Shield,
  Scan,
  CheckCircle,
  AlertCircle,
  Calendar,
  Filter
} from 'lucide-react';
import { useToast, ToastContainer } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import api, { tokenUtils } from '../utils/api';

const AuditTrailTimeline = () => {
  const [auditEvents, setAuditEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('24h');
  const [filterType, setFilterType] = useState('all');
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const { toasts, addToast, removeToast } = useToast();

  // Icon mapping
  const iconMap = {
    Package: Package,
    FileText: FileText,
    User: User,
    CheckCircle2: CheckCircle2,
    XCircle: XCircle,
    Shield: Shield,
    Scan: Scan,
    CheckCircle: CheckCircle,
  };

  // Status color mapping
  const statusColors = {
    green: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      icon: 'text-green-600',
      dot: 'bg-green-500'
    },
    amber: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      icon: 'text-yellow-600',
      dot: 'bg-yellow-500'
    },
    red: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      icon: 'text-red-600',
      dot: 'bg-red-500'
    }
  };

  useEffect(() => {
    fetchAuditTrail();
  }, [timeRange, filterType]);

  const fetchAuditTrail = async () => {
    try {
      setLoading(true);
      
      // Get current user role
      const currentUser = tokenUtils.getUser();
      const userRole = currentUser?.role;
      
      // Only admin users can access audit trail
      if (userRole !== 'admin') {
        console.warn('Audit trail is only available for admin users');
        setShowAccessDenied(true); // Show modal once
        setAuditEvents([]);
        setStats(null);
        setLoading(false);
        return;
      }
      
      // Fetch audit trail (admin only)
      const auditResponse = await api.get('/admin/audit-trail', {
        params: { timeRange, type: filterType, limit: 100 }
      });
      
      setAuditEvents(auditResponse.data);

      // Fetch statistics (admin only)
      const statsResponse = await api.get('/admin/audit-stats', {
        params: { timeRange }
      });
      
      setStats(statsResponse.data);
    } catch (error) {
      console.error('Error fetching audit trail:', error);
      addToast('Failed to load audit trail', 'error');
      setAuditEvents([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFullTime = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading audit trail..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Access Denied Modal - Show once */}
      {showAccessDenied && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-slideIn">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Shield className="text-red-600" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-red-900 mb-2">Access Denied</h3>
                <p className="text-red-700">
                  You do not have permission to view the audit trail. This feature is restricted to administrators only.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => window.history.back()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
          📊 Audit Trail Timeline
        </h1>
        <p className="text-gray-600">
          Complete activity log with color-coded status indicators
        </p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="card p-4">
            <div className="text-2xl font-bold text-primary-600">{stats.totalActivities}</div>
            <div className="text-sm text-gray-600">Total Activities</div>
          </div>
          <div className="card p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.stockReceived}</div>
            <div className="text-sm text-gray-600">Stock Received</div>
          </div>
          <div className="card p-4">
            <div className="text-2xl font-bold text-purple-600">{stats.prescriptionsCreated}</div>
            <div className="text-sm text-gray-600">Prescriptions</div>
          </div>
          <div className="card p-4">
            <div className="text-2xl font-bold text-green-600">{stats.deliveriesCompleted}</div>
            <div className="text-sm text-gray-600">Delivered</div>
          </div>
          <div className="card p-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.deliveriesPending}</div>
            <div className="text-sm text-gray-600">In Transit</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Time Range Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline mr-2" size={16} />
              Time Range
            </label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="input-field"
            >
              <option value="1h">Last Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Filter className="inline mr-2" size={16} />
              Activity Type
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="input-field"
            >
              <option value="all">All Activities</option>
              <option value="stock">Stock Management</option>
              <option value="prescription">Prescriptions</option>
              <option value="delivery">Medicine Delivery</option>
            </select>
          </div>

          {/* Refresh Button */}
          <div className="flex items-end">
            <button
              onClick={fetchAuditTrail}
              className="btn-primary px-6"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Color Legend */}
      <div className="card p-4 mb-6">
        <h3 className="font-semibold text-gray-900 mb-3">Status Colors:</h3>
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-700">Green</span>
            <span className="text-sm text-gray-600">- Verified & Delivered</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-700">Amber</span>
            <span className="text-sm text-gray-600">- In Transit / Pending</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-700">Red</span>
            <span className="text-sm text-gray-600">- Missing / Returned</span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="card p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Clock size={24} className="text-primary-600" />
          Activity Timeline
        </h2>

        {auditEvents.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600">No activities found for the selected filters</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-4 md:left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>

            {/* Timeline Events */}
            <div className="space-y-6">
              {auditEvents.map((event, index) => {
                const Icon = iconMap[event.icon] || Package;
                const colors = statusColors[event.status] || statusColors.amber;

                return (
                  <div key={index} className="relative pl-12 md:pl-20">
                    {/* Timeline Dot */}
                    <div className={`absolute left-2 md:left-5 w-6 h-6 ${colors.dot} rounded-full border-4 border-white shadow-md flex items-center justify-center`}>
                      <Icon size={12} className="text-white" />
                    </div>

                    {/* Event Card */}
                    <div className={`${colors.bg} ${colors.border} border-2 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`${colors.icon} p-2 bg-white rounded-lg`}>
                            <Icon size={20} />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{event.action}</h3>
                            <p className="text-sm text-gray-600">
                              By: <span className="font-medium">{event.performedBy}</span>
                              {event.performedByRole && (
                                <span className="text-gray-500"> ({event.performedByRole})</span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-700">
                            {formatTime(event.timestamp)}
                          </div>
                          <div className="text-xs text-gray-500">
                            {formatFullTime(event.timestamp)}
                          </div>
                        </div>
                      </div>

                      {event.details && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-sm text-gray-700">{event.details}</p>
                        </div>
                      )}

                      {/* Event Type Badge */}
                      <div className="mt-3">
                        <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                          event.status === 'green' ? 'bg-green-100 text-green-800' :
                          event.status === 'amber' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {event.type.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditTrailTimeline;
