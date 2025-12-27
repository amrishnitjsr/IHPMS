# Integrated Hospital & Pharmacy Management System (IHPMS) - Frontend

A modern, responsive React-based dashboard for managing hospital pharmacy operations.

## Features

### 📊 Dashboard
- Real-time inventory monitoring with low stock alerts
- Active prescription tracking
- Quick stats overview (Low Stock, Out of Stock, Expiring Soon, Active Prescriptions)
- Color-coded alerts for critical items

### 🔍 Barcode Scanning
- Quick medicine lookup via barcode scanning
- Auto-fill medicine details (name, manufacturer, batch, expiry)
- Real-time stock availability check
- Success animations for visual feedback

### 📦 Inventory Management
- Searchable inventory table with filters
- Color-coded rows for status visualization:
  - 🔴 Red: Expiring within 30 days
  - 🟡 Yellow: Low stock (< 10 units)
  - ⚫ Dark Red: Out of stock
- Export inventory to CSV
- Sort by name, quantity, or expiry date
- Responsive mobile and tablet views

### ✅ OTP Verification
- Numeric keypad interface for OTP entry
- Transaction ID verification
- Real-time validation
- Success screen with transaction details
- Mobile-optimized for tablet use by nurses

## Tech Stack

- **React 18.2.0** - UI framework
- **React Router DOM 6.20.0** - Navigation and routing
- **Tailwind CSS 3.3.6** - Utility-first styling
- **Lucide React 0.294.0** - Modern icon library
- **Axios 1.6.2** - HTTP client for API calls

## Project Structure

```
frontend/
├── public/
│   └── index.html              # HTML template
├── src/
│   ├── components/             # Reusable UI components
│   │   ├── Layout.jsx          # Main layout with sidebar navigation
│   │   ├── LoadingSpinner.jsx  # Loading indicator component
│   │   ├── Toast.jsx           # Toast notification system
│   │   ├── Modal.jsx           # Modal dialog component
│   │   └── ConfirmDialog.jsx   # Confirmation dialog
│   ├── pages/                  # Main application pages
│   │   ├── Dashboard.jsx       # Dashboard with stats and alerts
│   │   ├── ScanningPage.jsx    # Barcode scanning interface
│   │   ├── InventoryTable.jsx  # Inventory management table
│   │   └── OTPVerification.jsx # OTP verification screen
│   ├── utils/                  # Utility functions
│   │   └── api.js              # Axios configuration and API methods
│   ├── App.js                  # Main app component with routing
│   ├── index.js                # React entry point
│   └── index.css               # Global styles and Tailwind config
├── package.json                # Dependencies and scripts
├── tailwind.config.js          # Tailwind CSS configuration
└── postcss.config.js           # PostCSS configuration
```

## Installation

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Create a `.env` file in the frontend directory:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

3. Start the development server:
```bash
npm start
```

The application will open at `http://localhost:3000`

## Available Scripts

- `npm start` - Run development server (port 3000)
- `npm build` - Build for production
- `npm test` - Run test suite
- `npm run eject` - Eject from Create React App (irreversible)

## API Integration

The frontend communicates with the backend API through a centralized Axios instance configured in `utils/api.js`.

### API Modules

**Authentication** (`authAPI`):
- `login(credentials)` - User login
- `register(userData)` - Register new user
- `getMe()` - Get current user details
- `updateProfile(data)` - Update user profile
- `changePassword(data)` - Change password

**Stock Management** (`stockAPI`):
- `addStockInward(data)` - Add new stock
- `checkStock(barcode)` - Get medicine by barcode
- `getAllStock()` - Get all inventory items
- `approveStockInward(id)` - Approve stock entry

**Medicine Operations** (`medicineAPI`):
- `issueMedicine(data)` - Issue medicine with prescription
- `getMedicineStock(id)` - Get medicine details
- `addMedicine(data)` - Add new medicine
- `updateMedicine(id, data)` - Update medicine
- `deleteMedicine(id)` - Delete medicine

**Delivery Verification** (`deliveryAPI`):
- `verifyDelivery(transactionId, otp)` - Verify delivery with OTP
- `resendOTP(transactionId)` - Resend OTP
- `returnMedicine(transactionId, data)` - Process return

**Patient Management** (`patientAPI`):
- `createPatient(data)` - Register new patient
- `getPatient(uhid)` - Get patient by UHID
- `updatePatient(uhid, data)` - Update patient
- `searchPatients(query)` - Search patients

**Prescriptions** (`prescriptionAPI`):
- `createPrescription(data)` - Create new prescription
- `getPrescription(id)` - Get prescription details
- `getPatientPrescriptions(uhid)` - Get patient prescriptions
- `getPendingMedicines()` - Get pending medicine issues

### Authentication

JWT tokens are automatically:
- Added to request headers via interceptor
- Stored in localStorage
- Removed on 401 responses (triggers logout)

### Error Handling

The API module includes global error handling:
- **401**: Auto-logout and redirect to login
- **403**: Access forbidden notifications
- **404**: Resource not found handling
- **429**: Rate limit notifications
- **500**: Server error handling
- **Network errors**: Connection issue alerts

## Component Usage Examples

### Using Toast Notifications

```jsx
import { useToast, ToastContainer } from '../components/Toast';

const MyComponent = () => {
  const { toasts, addToast, removeToast } = useToast();

  const handleAction = () => {
    addToast('Action completed!', 'success', 3000);
    // Types: 'success', 'error', 'warning', 'info'
  };

  return (
    <div>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <button onClick={handleAction}>Trigger Toast</button>
    </div>
  );
};
```

### Using Modal

```jsx
import Modal from '../components/Modal';

const MyComponent = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      title="Modal Title"
      size="md" // sm, md, lg, xl, full
      footer={
        <>
          <button className="btn-secondary">Cancel</button>
          <button className="btn-primary">Confirm</button>
        </>
      }
    >
      <p>Modal content goes here</p>
    </Modal>
  );
};
```

### Using Confirm Dialog

```jsx
import ConfirmDialog from '../components/ConfirmDialog';

const MyComponent = () => {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDelete = () => {
    console.log('Item deleted');
  };

  return (
    <ConfirmDialog
      isOpen={showConfirm}
      onClose={() => setShowConfirm(false)}
      onConfirm={handleDelete}
      title="Delete Item"
      message="Are you sure you want to delete this item?"
      type="danger" // warning, danger, info
      confirmText="Delete"
      cancelText="Cancel"
    />
  );
};
```

### Using Loading Spinner

```jsx
import LoadingSpinner from '../components/LoadingSpinner';

const MyComponent = () => {
  return (
    <LoadingSpinner 
      size="md" // sm, md, lg, xl
      fullScreen={true} // centers on full screen
      text="Loading data..."
    />
  );
};
```

## Responsive Design

The application is fully responsive and optimized for:
- **Desktop**: Full sidebar navigation, table views
- **Tablet**: Collapsible sidebar, optimized touch targets
- **Mobile**: Hamburger menu, card-based layouts

### Breakpoints (Tailwind defaults)
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px

## Color Scheme

The application uses a custom primary color palette defined in `tailwind.config.js`:

```javascript
primary: {
  50: '#eff6ff',
  100: '#dbeafe',
  200: '#bfdbfe',
  300: '#93c5fd',
  400: '#60a5fa',
  500: '#3b82f6',
  600: '#2563eb',  // Primary brand color
  700: '#1d4ed8',
  800: '#1e40af',
  900: '#1e3a8a',
}
```

## Custom CSS Classes

Located in `index.css`:

```css
.card - Standard card container
.btn-primary - Primary action button
.btn-secondary - Secondary/cancel button
.input-field - Standard input field
.badge - Status badge
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Performance Optimization

- Code splitting with React lazy loading (ready for implementation)
- Memoized components for expensive renders
- Debounced search inputs
- Pagination for large data sets
- Optimized images and assets

## Future Enhancements

- [ ] Real-time notifications with WebSockets
- [ ] Offline mode with service workers
- [ ] Advanced analytics and reporting
- [ ] Batch operations for inventory
- [ ] Barcode scanner hardware integration
- [ ] Multi-language support (i18n)
- [ ] Dark mode theme
- [ ] Print receipts and reports
- [ ] Advanced filtering and saved views
- [ ] Role-based UI customization

## Troubleshooting

### API Connection Issues
- Verify `REACT_APP_API_URL` in `.env` file
- Ensure backend server is running on correct port
- Check CORS configuration in backend

### Build Errors
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Clear cache: `npm cache clean --force`

### Styling Issues
- Rebuild Tailwind: `npm run build:css` (if using separate Tailwind build)
- Check that Tailwind directives are in `index.css`

## Contributing

1. Create a feature branch: `git checkout -b feature/new-feature`
2. Make changes and test thoroughly
3. Commit with clear messages: `git commit -m "Add new feature"`
4. Push to branch: `git push origin feature/new-feature`
5. Create a pull request

## License

This project is part of the Integrated Hospital & Pharmacy Management System (IHPMS).

## Support

For issues or questions, please contact the development team or create an issue in the repository.
