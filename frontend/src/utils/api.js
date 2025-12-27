import axios from 'axios';

// Create axios instance with base configuration
const 
api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    // Handle request cancellation
    if (axios.isCancel(error) || error.name === 'AbortError' || error.name === 'CanceledError') {
      return Promise.reject({ name: 'CanceledError', message: 'Request cancelled' });
    }
    
    // Handle different error types
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;

      switch (status) {
        case 401:
          // Unauthorized - clear token and redirect to login
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
          break;
        case 403:
          // Forbidden - user doesn't have permission
          console.error('Access forbidden:', data.error);
          break;
        case 404:
          // Not found
          console.error('Resource not found:', data.error);
          break;
        case 429:
          // Too many requests
          console.error('Too many requests. Please try again later.');
          break;
        case 500:
          // Server error
          console.error('Server error:', data.error);
          break;
        default:
          console.error('Error:', data.error || 'Something went wrong');
      }

      return Promise.reject(data);
    } else if (error.request) {
      // Request made but no response received
      console.error('Network error. Please check your connection.');
      return Promise.reject({ error: 'Network error. Please check your connection.' });
    } else {
      // Something else happened
      console.error('Error:', error.message);
      return Promise.reject({ error: error.message });
    }
  }
);

// Auth API calls
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// Stock API calls
export const stockAPI = {
  addStockInward: (data) => api.post('/stock-inward', data),
  approveStockInward: (id) => api.put(`/stock-inward/${id}/approve`),
  getPendingApprovals: () => api.get('/stock-inward/pending'),
  checkStock: (barcode) => api.get(`/check-stock/${barcode}`),
  getAllStock: () => api.get('/check-stock'),
};

// Medicine API calls
export const medicineAPI = {
  issueMedicine: (data) => api.post('/issue-medicine', data),
  getMedicineStock: (id) => api.get(`/inventory/${id}`),
  addMedicine: (data) => api.post('/inventory', data),
  updateMedicine: (id, data) => api.put(`/inventory/${id}`, data),
  deleteMedicine: (id) => api.delete(`/inventory/${id}`),
};

// Delivery API calls
export const deliveryAPI = {
  verifyDelivery: (transactionId, otp) => api.put(`/verify-delivery/${transactionId}`, { otp }),
  resendOTP: (transactionId) => api.post(`/verify-delivery/${transactionId}/resend-otp`),
  returnMedicine: (transactionId, data) => api.post(`/verify-delivery/${transactionId}/return`, data),
};

// Patient API calls
export const patientAPI = {
  createPatient: (data) => api.post('/patients', data),
  getPatient: (uhid) => api.get(`/patients/${uhid}`),
  updatePatient: (uhid, data) => api.put(`/patients/${uhid}`, data),
  searchPatients: (query) => api.get('/patients/search', { params: query }),
  admitPatient: (uhid, data) => api.put(`/patients/${uhid}/admit`, data),
  dischargePatient: (uhid) => api.put(`/patients/${uhid}/discharge`),
};

// Prescription API calls
export const prescriptionAPI = {
  createPrescription: (data) => api.post('/prescriptions', data),
  getPrescription: (id) => api.get(`/prescriptions/${id}`),
  getPatientPrescriptions: (uhid) => api.get(`/prescriptions/patient/${uhid}`),
  getPendingMedicines: () => api.get('/prescriptions/pending-medicines'),
  updatePrescriptionStatus: (id, status) => api.put(`/prescriptions/${id}/status`, { status }),
};

// Token management utilities
export const tokenUtils = {
  setToken: (token) => localStorage.setItem('token', token),
  getToken: () => localStorage.getItem('token'),
  removeToken: () => localStorage.removeItem('token'),
  setUser: (user) => localStorage.setItem('user', JSON.stringify(user)),
  getUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
  removeUser: () => localStorage.removeItem('user'),
  isAuthenticated: () => !!localStorage.getItem('token'),
};

export default api;
