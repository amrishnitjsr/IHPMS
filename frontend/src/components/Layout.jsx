import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Scan, 
  Package, 
  CheckSquare,
  Menu,
  X,
  LogOut,
  User,
  Settings,
  Users,
  Shield,
  Receipt,
  AlertCircle
} from 'lucide-react';
import { tokenUtils } from '../utils/api';
import Modal from './Modal';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const user = tokenUtils.getUser();
    setCurrentUser(user);
  }, []);

  const navigation = [
    { name: 'Admin Dashboard', href: '/admin', icon: Shield, roles: ['admin'] },
    { name: 'User Management', href: '/users', icon: Users, roles: ['admin'] },
    { name: 'Audit Trail', href: '/audit-trail', icon: CheckSquare, roles: ['admin'] },
    { name: 'Medicine Issued Records', href: '/store', icon: Receipt, roles: ['store', 'admin'] },
    { name: 'Scan Barcode', href: '/scan', icon: Scan, roles: ['staff', 'store'] },
    { name: 'Inventory', href: '/inventory', icon: Package, roles: ['all'] },
    { name: 'Verify OTP', href: '/verify', icon: CheckSquare, roles: ['staff'] },
  ];

  const filteredNavigation = navigation.filter(item => 
    item.roles.includes('all') || 
    (currentUser && item.roles.includes(currentUser.role))
  );

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    tokenUtils.removeToken();
    tokenUtils.removeUser();
    setShowLogoutConfirm(false);
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Package className="text-white" size={20} />
            </div>
            <div>
              <h1 className="font-bold text-gray-900">IHPMS</h1>
              <p className="text-xs text-gray-600">Medical Store</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200 flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
              <Package className="text-white" size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900">IHPMS</h1>
              <p className="text-xs text-gray-600">Medical Store</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {filteredNavigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-primary-50 text-primary-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
              <User className="text-primary-600" size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-gray-900 truncate">
                {currentUser 
                  ? `${currentUser.firstName || currentUser.name?.split(' ')[0] || 'User'} ${currentUser.lastName || currentUser.name?.split(' ').slice(1).join(' ') || ''}`
                  : 'User'}
              </div>
              <div className="text-xs text-gray-600 capitalize">{currentUser?.role || 'Staff'}</div>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button className="btn-secondary text-sm py-2 flex items-center justify-center gap-1">
              <Settings size={14} />
              Settings
            </button>
            <button 
              onClick={handleLogout}
              className="btn-secondary text-sm py-2 flex items-center justify-center gap-1 text-red-600 hover:bg-red-50"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={() => setSidebarOpen(false)}
          ></div>

          {/* Sidebar */}
          <aside className="absolute inset-y-0 left-0 w-64 bg-white flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <Package className="text-white" size={20} />
                </div>
                <div>
                  <h1 className="font-bold text-gray-900">IHPMS</h1>
                  <p className="text-xs text-gray-600">Medical Store</p>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>
filteredN
            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
              {filteredNavigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      active
                        ? 'bg-primary-50 text-primary-700 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon size={20} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* User Section */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                  <User className="text-primary-600" size={20} />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm text-gray-900">
                    {currentUser 
                      ? `${currentUser.firstName || currentUser.name?.split(' ')[0] || 'User'} ${currentUser.lastName || currentUser.name?.split(' ').slice(1).join(' ') || ''}`
                      : 'User'}
                  </div>
                  <div className="text-xs text-gray-600 capitalize">{currentUser?.role || 'Staff'}</div>
                </div>
              </div>
              <div className="mt-2 space-y-2">
                <button className="w-full btn-secondary text-sm py-2 flex items-center justify-center gap-2">
                  <Settings size={16} />
                  Settings
                </button>
                <button 
                  onClick={handleLogout}
                  className="w-full btn-secondary text-sm py-2 flex items-center justify-center gap-2 text-red-600 hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:ml-64">
        {children}
      </main>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title="Confirm Logout"
        size="sm"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="text-red-600" size={24} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Are you sure you want to logout?
          </h3>
          <p className="text-sm text-gray-600 mb-6">
            You will need to login again to access the system.
          </p>
          <div className="flex gap-3 w-full">
            <button
              onClick={() => setShowLogoutConfirm(false)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={confirmLogout}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Layout;
