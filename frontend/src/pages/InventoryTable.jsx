import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  AlertTriangle,
  Calendar,
  Package,
  TrendingDown,
  RefreshCw
} from 'lucide-react';
import api from '../utils/api';

const InventoryTable = () => {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    fetchInventory();
  }, []);

  useEffect(() => {
    filterAndSortInventory();
  }, [searchTerm, filterStatus, sortBy, inventory]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await api.get('/check-stock');
      
      // Safely access alerts data with fallbacks
      const alerts = response.data?.alerts || {
        lowStock: { items: [] },
        expiringSoon: { items: [] }
      };
      
      // Combine all inventory items from different categories
      const allItems = [
        ...(alerts.lowStock?.items || []).map(item => ({
          ...item,
          statusType: item.currentStock === 0 ? 'outOfStock' : 'lowStock'
        })),
        ...(alerts.expiringSoon?.items || []).map(item => ({
          ...item,
          statusType: 'expiring'
        })),
        // In real app, fetch complete inventory
      ];

      // Remove duplicates based on barcode
      const uniqueItems = Array.from(
        new Map(allItems.map(item => [item.barcode, item])).values()
      );

      setInventory(uniqueItems);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      // Set empty inventory on error to prevent crashes
      setInventory([]);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortInventory = () => {
    let filtered = [...inventory];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.medicineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.manufacturer.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(item => item.statusType === filterStatus);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.medicineName.localeCompare(b.medicineName);
        case 'stock':
          return a.currentStock - b.currentStock;
        case 'expiry':
          return new Date(a.expiryDate) - new Date(b.expiryDate);
        default:
          return 0;
      }
    });

    setFilteredInventory(filtered);
  };

  const getRowColor = (item) => {
    // Red for expiring soon
    if (item.statusType === 'expiring') {
      return 'bg-red-50 border-l-4 border-red-500';
    }
    // Yellow for low stock
    if (item.statusType === 'lowStock') {
      return 'bg-yellow-50 border-l-4 border-yellow-500';
    }
    // Dark red for out of stock
    if (item.statusType === 'outOfStock') {
      return 'bg-red-100 border-l-4 border-red-700';
    }
    return 'bg-white border-l-4 border-transparent';
  };

  const exportToCSV = () => {
    const headers = ['Barcode', 'Medicine Name', 'MG', 'Manufacturer', 'Stock', 'Expiry', 'Status'];
    const rows = filteredInventory.map(item => [
      item.barcode,
      item.medicineName,
      item.mg,
      item.manufacturer,
      item.currentStock,
      new Date(item.expiryDate).toLocaleDateString(),
      item.statusType
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-gray-600 mt-1">{filteredInventory.length} items</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchInventory}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          <button
            onClick={exportToCSV}
            className="btn-primary flex items-center gap-2"
          >
            <Download size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, barcode..."
                className="input-field pl-10"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status Filter
            </label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="input-field pl-10 appearance-none"
              >
                <option value="all">All Items</option>
                <option value="outOfStock">Out of Stock</option>
                <option value="lowStock">Low Stock</option>
                <option value="expiring">Expiring Soon</option>
              </select>
            </div>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field appearance-none"
            >
              <option value="name">Medicine Name</option>
              <option value="stock">Stock Level</option>
              <option value="expiry">Expiry Date</option>
            </select>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-100 border-l-4 border-red-700"></div>
              <span className="text-gray-700">Out of Stock</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-50 border-l-4 border-yellow-500"></div>
              <span className="text-gray-700">Low Stock</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-50 border-l-4 border-red-500"></div>
              <span className="text-gray-700">Expiring Soon</span>
            </div>
          </div>
        </div>
      </div>

      {/* Table - Desktop View */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Barcode
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Medicine Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Dosage
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Manufacturer
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Expiry Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredInventory.map((item, index) => (
                <tr 
                  key={index} 
                  className={`${getRowColor(item)} hover:bg-opacity-80 transition-colors`}
                >
                  <td className="px-4 py-3 text-sm font-mono text-gray-900">
                    {item.barcode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{item.medicineName}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {item.mg} mg
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {item.manufacturer}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-bold ${
                        item.currentStock === 0 
                          ? 'text-red-700' 
                          : item.currentStock <= item.lowStockThreshold 
                          ? 'text-orange-600' 
                          : 'text-green-600'
                      }`}>
                        {item.currentStock}
                      </span>
                      {item.currentStock <= item.lowStockThreshold && (
                        <TrendingDown size={16} className="text-red-600" />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-1 text-gray-700">
                      <Calendar size={14} />
                      {new Date(item.expiryDate).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {item.statusType === 'outOfStock' && (
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold flex items-center gap-1 w-fit">
                        <AlertTriangle size={12} />
                        Out of Stock
                      </span>
                    )}
                    {item.statusType === 'lowStock' && (
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold flex items-center gap-1 w-fit">
                        <TrendingDown size={12} />
                        Low Stock
                      </span>
                    )}
                    {item.statusType === 'expiring' && (
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold flex items-center gap-1 w-fit">
                        <Calendar size={12} />
                        Expiring Soon
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredInventory.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Package size={48} className="mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No items found</p>
            <p className="text-sm">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      {/* Cards - Mobile View */}
      <div className="md:hidden space-y-3">
        {filteredInventory.map((item, index) => (
          <div 
            key={index}
            className={`${getRowColor(item)} rounded-lg p-4 shadow-sm`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="font-bold text-gray-900 text-lg">{item.medicineName}</div>
                <div className="text-sm text-gray-600">{item.mg} mg</div>
              </div>
              <div className="text-right">
                <div className={`text-2xl font-bold ${
                  item.currentStock === 0 
                    ? 'text-red-700' 
                    : item.currentStock <= item.lowStockThreshold 
                    ? 'text-orange-600' 
                    : 'text-green-600'
                }`}>
                  {item.currentStock}
                </div>
                <div className="text-xs text-gray-500">units</div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Barcode:</span>
                <span className="font-mono font-medium">{item.barcode}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Manufacturer:</span>
                <span className="font-medium">{item.manufacturer}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Expiry:</span>
                <span className="font-medium">{new Date(item.expiryDate).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-gray-200">
              {item.statusType === 'outOfStock' && (
                <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                  <AlertTriangle size={12} />
                  Out of Stock
                </span>
              )}
              {item.statusType === 'lowStock' && (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                  <TrendingDown size={12} />
                  Low Stock
                </span>
              )}
              {item.statusType === 'expiring' && (
                <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                  <Calendar size={12} />
                  Expiring Soon
                </span>
              )}
            </div>
          </div>
        ))}

        {filteredInventory.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Package size={48} className="mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No items found</p>
            <p className="text-sm">Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryTable;
