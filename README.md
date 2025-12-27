# 🏥 Integrated Hospital & Pharmacy Management System (IHPMS)

> A comprehensive Node.js/React-based hospital management system with advanced patient tracking, medicine distribution, billing, and security features.

## 📋 Table of Contents
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Quick Start](#-quick-start)
- [Documentation](#-documentation)
- [Project Structure](#-project-structure)
- [Environment Setup](#-environment-setup)
- [First Time Setup](#-first-time-setup)

---

## ✨ Features

### 👥 Role-Based Access Control (RBAC)
- **Admin**: Complete system oversight, staff management, discharge reports, revenue tracking
- **Staff**: Patient registration, admissions, medicine transactions
- **Ward Boy**: Medicine delivery with OTP verification
- **Nurse**: Medicine verification and approval

### 🏥 Patient Management
- **Master Record System**: One patient, multiple admissions (no duplicates)
- Intelligent duplicate detection (mobile number + name + DOB)
- Complete visit history tracking
- Patient cards with barcodes
- Real-time patient status (Admitted/Discharged/Treatment)

### 💊 Medicine & Inventory
- Stock inward management with expiry tracking
- OTP-based medicine delivery system
- Anti-theft mechanism (verification by 2 staff members)
- Real-time stock levels and expiry alerts
- Transaction history with detailed audit trail

### 💰 Billing & Discharge
- Comprehensive billing system with partial payment support
- Discharge reports with treatment summaries
- Revenue tracking and financial reports
- Pending amount management
- Payment history for all patients

### 🔒 Security Features
- JWT-based authentication
- OTP verification for critical operations
- Admin account recovery system
- Audit trail for all transactions
- Role-based API access control

### 📊 Analytics & Reporting
- Admin dashboard with revenue insights
- Date-filtered discharge reports (Today/Week/Month/Year)
- Real-time statistics (admissions, revenue, pending amounts)
- Staff performance tracking
- Medicine usage analytics

---

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js (v16+)
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT, bcrypt
- **Real-time**: WebSocket
- **Scheduling**: node-cron

### Frontend
- **Library**: React 18
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Routing**: React Router v6

---

## 🚀 Quick Start

### Prerequisites
- Node.js v16 or higher
- MongoDB Atlas account (or local MongoDB)
- npm or yarn

### Installation

1. **Clone and install**
   ```bash
   git clone <repository-url>
   cd IHPMS
   npm install
   cd frontend && npm install && cd ..
   ```

2. **Environment setup**
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI and secrets
   ```

3. **Start the application**
   ```bash
   # Terminal 1 - Backend
   npm start

   # Terminal 2 - Frontend
   cd frontend && npm start
   ```

4. **Access**
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:5000`

---

## 📖 Documentation

Comprehensive documentation in `/docs`:

- **[Admin Recovery Guide](docs/admin-recovery.md)** - OTP-based account recovery
- **[RBAC Implementation](docs/rbac-guide.md)** - Role-based access control
- **[Patient Workflow](docs/patient-workflow.md)** - Master record system
- **[Anti-Theft System](docs/anti-theft.md)** - Medicine delivery security
- **[Migration Guide](docs/migration-guide.md)** - Database updates
- **[API Documentation](API_DOCUMENTATION.md)** - Complete API reference

---

## 📁 Project Structure

```
IHPMS/
├── server.js                 # Main application entry
├── config/
│   └── database.js           # MongoDB connection
├── models/                   # Mongoose schemas (Patient, Staff, Admission, etc.)
├── controllers/              # Business logic
├── routes/                   # API routes
├── middleware/               # Auth, error handling, RBAC
├── utils/                    # JWT, OTP, scheduler, WebSocket
├── frontend/                 # React application
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   └── utils/api.js      # API service layer
│   └── public/
├── docs/                     # Documentation
├── README.md                 # This file
└── API_DOCUMENTATION.md      # API reference
```

---

## 🔧 Environment Setup

Create `.env` file in root:

```env
# Server
NODE_ENV=development
PORT=5000

# Database
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Security
BCRYPT_SALT_ROUNDS=10

# Admin Recovery
ADMIN_RECOVERY_EMAIL=admin@ihpms.com
ADMIN_RECOVERY_MOBILE=+911234567890

# OTP Settings
OTP_EXPIRY_MINUTES=10
MAX_OTP_ATTEMPTS=5
```

**Important**: Never commit `.env` to version control!

---

## 🎬 First Time Setup

### Step 1: Create Admin Account

**Option A - Admin Recovery System** (Recommended):
1. Go to login page → "Admin Account Recovery"
2. Verify with email/mobile from `.env`
3. Enter OTP (check console if email/SMS not configured)
4. Create new admin account

**Option B - Manual MongoDB Insert**:
```javascript
{
  name: "Admin",
  username: "admin",
  email: "admin@ihpms.com",
  phone: "+911234567890",
  role: "admin",
  passwordHash: "<bcrypt_hash>",
  isActive: true
}
```

### Step 2: Login & Create Staff

- Login as admin at `http://localhost:3000/admin`
- Create staff: Doctors, Nurses, Ward Boys, Store Keepers

### Step 3: Add Inventory

Use Stock Inward feature to add medicines with batch numbers, expiry dates, prices

### Step 4: Start Operations

- Register patients (auto duplicate detection)
- Create admissions
- Issue medicines with OTP
- Process discharges with billing

---

## 🔑 Key Workflows

### Patient Registration → Admission
1. Staff registers patient → System checks duplicates by mobile/name+DOB
2. Patient master record created/updated
3. New admission linked to patient
4. Patient card with barcode generated

### Medicine Distribution (Anti-Theft)
1. Doctor creates prescription
2. Ward boy initiates issue → OTP generated
3. Nurse verifies → Confirms delivery
4. OTP validated → Stock updated → Audit trail

### Discharge & Billing
1. Staff initiates discharge
2. System calculates: Admission + Medicine + Additional charges
3. Accepts full/partial payment
4. Discharge report generated
5. Financial records updated

---

## 🐛 Troubleshooting

**Backend won't start**
- Check MongoDB URI in `.env`
- Verify all env variables are set
- Run `npm install`

**Frontend won't connect**
- Ensure backend runs on port 5000
- Check `frontend/src/utils/api.js` for correct URL
- Verify CORS in `server.js`

**Admin recovery not working**
- Check `ADMIN_RECOVERY_EMAIL` and `ADMIN_RECOVERY_MOBILE` in `.env`
- Look for OTP in server console
- Ensure OTP entered within 10 minutes

---

## 📝 Refactoring & Maintenance

Recent improvements:
- ✅ Removed Mongoose duplicate index warnings (6 fixes)
- ✅ Consolidated documentation (17 files → 5 organized docs)
- ✅ Removed unused code (examples.js, Register.jsx, OwnerDashboard.jsx)
- ✅ Security fix (removed public staff registration endpoint)

See [REFACTORING_PROGRESS.md](REFACTORING_PROGRESS.md) for details.

---

**Built with ❤️ for Healthcare Professionals**
