import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { tokenUtils } from './utils/api';
import './index.css';

// Eager load critical components
import Layout from './components/Layout';
import Login from './pages/Login';
import LoadingSpinner from './components/LoadingSpinner';

// Lazy load route components for code splitting
const ScanningPage = lazy(() => import('./pages/ScanningPage'));
const InventoryTable = lazy(() => import('./pages/InventoryTable'));
const OTPVerification = lazy(() => import('./pages/OTPVerification'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminAccountRecovery = lazy(() => import('./pages/AdminAccountRecovery'));
const StoreDashboard = lazy(() => import('./pages/StoreDashboard'));
const StaffDashboard = lazy(() => import('./pages/StaffDashboard'));
const ActiveAdmissions = lazy(() => import('./pages/ActiveAdmissions'));
const DischargedPatients = lazy(() => import('./pages/DischargedPatients'));
const DischargeReportPrint = lazy(() => import('./pages/DischargeReportPrint'));
const AuditTrailTimeline = lazy(() => import('./pages/AuditTrailTimeline'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const MedicineSalesStats = lazy(() => import('./pages/MedicineSalesStats'));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <LoadingSpinner />
      <p className="text-gray-600 mt-4">Loading...</p>
    </div>
  </div>
);

// Protected Route Component - blocks admin from accessing store
const ProtectedStoreRoute = ({ children }) => {
  const user = tokenUtils.getUser();
  
  // If user is admin, redirect to admin dashboard
  if (user && user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  
  // If user is not store manager, redirect to home
  if (user && user.role !== 'store') {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public routes - no layout */}
          <Route path="/login" element={<Login />} />
          <Route path="/admin/account-recovery" element={<AdminAccountRecovery />} />
        
        {/* Protected routes - with layout */}
        <Route path="/" element={<Navigate to="/store" replace />} />
        <Route path="/admin" element={<Layout><AdminDashboard /></Layout>} />
        <Route path="/admin/medicine-sales" element={<Layout><MedicineSalesStats /></Layout>} />
        <Route path="/store" element={
          <ProtectedStoreRoute>
            <Layout><StoreDashboard /></Layout>
          </ProtectedStoreRoute>
        } />
        <Route path="/staff-dashboard" element={<Layout><StaffDashboard /></Layout>} />
        <Route path="/active-admissions" element={<Layout><ActiveAdmissions /></Layout>} />
        <Route path="/discharged-patients" element={<Layout><DischargedPatients /></Layout>} />
        <Route path="/discharge/report/:reportId" element={<DischargeReportPrint />} />
        <Route path="/audit-trail" element={<Layout><AuditTrailTimeline /></Layout>} />
        <Route path="/scan" element={<Layout><ScanningPage /></Layout>} />
        <Route path="/inventory" element={<Layout><InventoryTable /></Layout>} />
        <Route path="/verify" element={<Layout><OTPVerification /></Layout>} />
        <Route path="/users" element={<Layout><UserManagement /></Layout>} />
      </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
