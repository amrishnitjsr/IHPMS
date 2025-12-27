import React, { useState, useEffect } from 'react';
import { 
  Scan, 
  CheckCircle2, 
  XCircle, 
  Package, 
  Calendar,
  Building2,
  Hash,
  Loader2
} from 'lucide-react';
import api from '../utils/api';
import { useToast, ToastContainer } from '../components/Toast';

const ScanningPage = () => {
  const [barcode, setBarcode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { toasts, addToast, removeToast } = useToast();
  const [medicineData, setMedicineData] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');

  useEffect(() => {
    // Simulate barcode scanner input
    const handleKeyPress = (e) => {
      // If Enter key is pressed and barcode field is focused, trigger scan
      if (e.key === 'Enter' && barcode) {
        handleScan();
      }
    };
    
    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [barcode]);

  const handleScan = async () => {
    if (!barcode.trim()) {
      setError('Please enter a barcode');
      return;
    }

    setScanning(true);
    setError('');
    setSuccess(false);
    setMedicineData(null);

    try {
      // Fetch medicine details by barcode
      const response = await api.get(`/check-stock/${barcode}`);
      
      if (response.data.success) {
        setMedicineData(response.data.data);
        setSuccess(true);
        
        // Auto-hide success message after 2 seconds
        setTimeout(() => {
          // Don't hide if user is entering data
          if (!quantity && !unitPrice) {
            // setSuccess(false);
          }
        }, 3000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Medicine not found. Please check the barcode.');
      setMedicineData(null);
    } finally {
      setScanning(false);
    }
  };

  const handleReset = () => {
    setBarcode('');
    setMedicineData(null);
    setSuccess(false);
    setError('');
    setQuantity('');
    setUnitPrice('');
  };

  const handleAddStock = async () => {
    if (!quantity || !unitPrice) {
      setError('Please enter quantity and unit price');
      return;
    }

    try {
      // This would call the stock-in endpoint
      
      alert('Stock added successfully! (Connect to backend API)');
      handleReset();
    } catch (err) {
      setError('Failed to add stock');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Barcode Scanner</h1>
        <p className="text-gray-600 mt-1">Scan or enter barcode to view medicine details</p>
      </div>

      {/* Scanning Interface */}
      <div className="card">
        {/* Scanner Animation */}
        <div className="relative mb-6">
          <div className={`mx-auto w-full max-w-md aspect-video bg-gradient-to-br from-primary-50 to-blue-50 rounded-xl flex items-center justify-center border-4 ${
            scanning ? 'border-primary-500 animate-pulse' : 'border-gray-200'
          }`}>
            {scanning ? (
              <Loader2 className="text-primary-600 animate-spin" size={64} />
            ) : success ? (
              <CheckCircle2 className="text-green-600 animate-bounce-slow" size={64} />
            ) : (
              <Scan className="text-gray-400" size={64} />
            )}
          </div>
          
          {scanning && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full max-w-md h-1 bg-primary-600 animate-pulse"></div>
            </div>
          )}
        </div>

        {/* Barcode Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter Barcode
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleScan()}
                placeholder="MED123456"
                disabled={scanning}
                className="input-field flex-1 text-lg font-mono"
                autoFocus
              />
              <button
                onClick={handleScan}
                disabled={scanning || !barcode}
                className="btn-primary px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {scanning ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <Scan size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <XCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          {/* Success Message with Medicine Details */}
          {success && medicineData && (
            <div className="space-y-4 animate-fadeIn">
              {/* Success Banner */}
              <div className="flex items-center gap-3 p-4 bg-green-50 border-2 border-green-500 rounded-lg">
                <CheckCircle2 className="text-green-600 flex-shrink-0" size={32} />
                <div className="flex-1">
                  <div className="font-bold text-green-900 text-lg">Medicine Found!</div>
                  <div className="text-green-700 text-sm">Details auto-filled below</div>
                </div>
              </div>

              {/* Medicine Details Card */}
              <div className="bg-gradient-to-br from-blue-50 to-primary-50 rounded-xl p-6 border-2 border-primary-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Medicine Name</div>
                      <div className="text-xl font-bold text-gray-900">
                        {medicineData.medicineName}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <Package size={14} />
                          Dosage
                        </div>
                        <div className="text-lg font-semibold text-primary-700">
                          {medicineData.mg} mg
                        </div>
                      </div>
                      
                      <div>
                        <div className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <Hash size={14} />
                          Barcode
                        </div>
                        <div className="text-sm font-mono font-semibold text-gray-900">
                          {medicineData.barcode}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                        <Building2 size={14} />
                        Manufacturer
                      </div>
                      <div className="font-semibold text-gray-900">
                        {medicineData.manufacturer}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-sm text-gray-600 mb-1">Current Stock</div>
                        <div className={`text-2xl font-bold ${
                          medicineData.currentStock === 0 
                            ? 'text-red-600' 
                            : medicineData.status.isLowStock 
                            ? 'text-orange-600' 
                            : 'text-green-600'
                        }`}>
                          {medicineData.currentStock}
                        </div>
                      </div>
                      
                      <div>
                        <div className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <Calendar size={14} />
                          Expiry
                        </div>
                        <div className={`text-sm font-semibold ${
                          medicineData.status.isExpired 
                            ? 'text-red-600' 
                            : medicineData.status.isNearExpiry 
                            ? 'text-orange-600' 
                            : 'text-gray-900'
                        }`}>
                          {new Date(medicineData.expiryDate).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    {/* Status Badges */}
                    <div className="flex flex-wrap gap-2">
                      {medicineData.status.isLowStock && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
                          Low Stock
                        </span>
                      )}
                      {medicineData.status.isNearExpiry && (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                          Expiring Soon
                        </span>
                      )}
                      {medicineData.status.availability === 'AVAILABLE' && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                          Available
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Manual Input Fields */}
              <div className="bg-white rounded-lg border-2 border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Add Stock Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity Received
                    </label>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="100"
                      className="input-field"
                      min="1"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unit Price
                    </label>
                    <input
                      type="number"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      placeholder="5.50"
                      className="input-field"
                      step="0.01"
                      min="0"
                    />
                  </div>
                </div>

                {quantity && unitPrice && (
                  <div className="mt-4 p-3 bg-primary-50 rounded-lg">
                    <div className="text-sm text-gray-600">Total Amount</div>
                    <div className="text-2xl font-bold text-primary-700">
                      {(parseFloat(quantity) * parseFloat(unitPrice)).toFixed(2)}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleAddStock}
                  disabled={!quantity || !unitPrice}
                  className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add to Stock
                </button>
                <button
                  onClick={handleReset}
                  className="btn-secondary"
                >
                  Scan Another
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">📋 Instructions</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Use a barcode scanner or manually enter the barcode</li>
          <li>• Press Enter or click Scan to fetch medicine details</li>
          <li>• Details will be auto-filled if medicine exists in inventory</li>
          <li>• Enter quantity and unit price to add stock</li>
        </ul>
      </div>
    </div>
  );
};

export default ScanningPage;
