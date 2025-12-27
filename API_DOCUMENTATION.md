# Integrated Hospital & Pharmacy Management System (IHPMS)
## Backend API Documentation

A secure Node.js Express backend API with JWT authentication for managing hospital pharmacy operations.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
Create a `.env` file in the root directory:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/ihpms
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
OTP_EXPIRY_MINUTES=15
BCRYPT_SALT_ROUNDS=10
```

### 3. Start MongoDB
```bash
# Make sure MongoDB is running
mongod
```

### 4. Run Server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

Server will run at: **http://localhost:5000**

---

## 🔐 Authentication

All protected routes require JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

### Role-Based Access Control

| Role | Access |
|------|--------|
| **Doctor** | View prescriptions, patient history |
| **Nurse** | Issue medicine, verify delivery (OTP) |
| **StoreKeeper** | Manage inventory, approve stock |
| **WardBoy** | View assigned deliveries |

---

## 📡 API Endpoints

### Authentication Endpoints

#### 1. Register Staff
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Dr. John Smith",
  "phone": "9876543210",
  "role": "Doctor",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Staff member registered successfully",
  "data": {
    "staff": {
      "id": "...",
      "name": "Dr. John Smith",
      "phone": "9876543210",
      "role": "Doctor",
      "isActive": true
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 2. Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "phone": "9876543210",
  "password": "securePassword123"
}
```

#### 3. Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

---

### Stock Management Endpoints

#### 1. POST /stock-in - Add Stock Inward
**Purpose:** Scan barcode, auto-fill medicine details, manually enter quantity

**Access:** StoreKeeper only

```http
POST /api/stock-in
Authorization: Bearer <token>
Content-Type: application/json

{
  "barcode": "MED123456",
  "qtyReceived": 100,
  "unitPrice": 5.50,
  "mrName": "Mr. Sales Representative",
  "invoiceNumber": "INV2025001",
  "invoicePhotoUrl": "https://example.com/invoice.jpg"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Stock inward entry created successfully. Pending approval.",
  "data": {
    "stockInward": {
      "id": "...",
      "invoiceNumber": "INV2025001",
      "status": "PendingApproval"
    },
    "medicineDetails": {
      "name": "Paracetamol",
      "mg": 500,
      "manufacturer": "Pharma Corp",
      "currentStock": 50,
      "newStockAfterApproval": 150
    }
  }
}
```

**Features:**
- ✅ Scans barcode and auto-fills medicine details from inventory
- ✅ Validates medicine exists and is not expired
- ✅ Creates stock entry with "PendingApproval" status
- ✅ Shows current stock and projected stock after approval

#### 2. Approve Stock Inward
```http
PUT /api/stock-in/:id/approve
Authorization: Bearer <token>
```

---

### Inventory Endpoints

#### 1. GET /check-stock - Check Stock Levels
**Purpose:** Alert when stock is below 10 units (or custom threshold)

**Access:** Doctor, Nurse, StoreKeeper

```http
GET /api/check-stock
Authorization: Bearer <token>
```

**Optional Query Parameters:**
- `threshold` - Custom low stock threshold (e.g., `?threshold=20`)

**Response:**
```json
{
  "success": true,
  "alerts": {
    "lowStock": {
      "count": 5,
      "threshold": 10,
      "items": [
        {
          "id": "...",
          "barcode": "MED123456",
          "medicineName": "Paracetamol",
          "mg": 500,
          "currentStock": 8,
          "lowStockThreshold": 10,
          "status": "LOW_STOCK",
          "urgency": "HIGH"
        }
      ]
    },
    "outOfStock": {
      "count": 2,
      "items": [...]
    },
    "expired": {
      "count": 1,
      "items": [...]
    },
    "expiringSoon": {
      "count": 3,
      "within": "30 days",
      "items": [...]
    }
  }
}
```

**Features:**
- ✅ Alerts for stock below threshold (default: 10 units)
- ✅ Identifies out-of-stock medicines (0 units)
- ✅ Lists expired medicines
- ✅ Warns about medicines expiring within 30 days
- ✅ Custom threshold support

#### 2. Get Specific Medicine Stock
```http
GET /api/check-stock/:barcode
Authorization: Bearer <token>
```

---

### Medicine Issuance Endpoints

#### 1. POST /issue-medicine - Issue Medicine to Patient
**Purpose:** Only allow if Doctor prescribed it for Patient UHID. Generate 4-digit OTP for Ward Boy.

**Access:** Nurse, StoreKeeper

```http
POST /api/issue-medicine
Authorization: Bearer <token>
Content-Type: application/json

{
  "UHID": "UH2025001",
  "medicineBarcode": "MED123456",
  "quantity": 10,
  "wardBoyId": "64abc123...",
  "nurseId": "64def456...",
  "prescriptionId": "64ghi789..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Medicine issued successfully. OTP sent to ward boy.",
  "data": {
    "transaction": {
      "id": "...",
      "patient": {
        "UHID": "UH2025001",
        "name": "Jane Doe",
        "bedNumber": "A-101"
      },
      "medicine": {
        "name": "Paracetamol",
        "mg": 500,
        "barcode": "MED123456",
        "quantityIssued": 10
      },
      "prescription": {
        "id": "...",
        "prescribedBy": "Dr. John Smith",
        "totalPrescribed": 30,
        "previouslyIssued": 0,
        "nowIssued": 10,
        "remaining": 20,
        "status": "PartiallyIssued"
      },
      "wardBoy": {
        "id": "...",
        "name": "Tom Ward",
        "phone": "9876543212"
      },
      "otp": {
        "code": "1234",
        "expiresAt": "2025-12-25T10:30:00Z",
        "validFor": "15 minutes"
      },
      "deliveryStatus": "In-Transit"
    },
    "inventory": {
      "previousStock": 100,
      "currentStock": 90,
      "isLowStock": false
    }
  }
}
```

**Security Features:**
- ✅ **Prescription Validation:** Verifies doctor prescribed medicine for patient
- ✅ **Patient Status Check:** Only issues to admitted patients
- ✅ **Stock Verification:** Checks sufficient inventory
- ✅ **Expiry Check:** Prevents issuing expired medicines
- ✅ **Quantity Validation:** Cannot exceed prescribed amount
- ✅ **4-Digit OTP:** Generated for ward boy verification
- ✅ **Role Verification:** Validates ward boy and nurse

---

### Delivery Verification Endpoints

#### 1. PUT /verify-delivery/:transactionId - Verify Delivery with OTP
**Purpose:** Nurse enters OTP to confirm Ward Boy delivered medicine

**Access:** Nurse only

```http
PUT /api/verify-delivery/:transactionId
Authorization: Bearer <token>
Content-Type: application/json

{
  "otp": "1234"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully. Medicine delivery confirmed.",
  "data": {
    "transaction": {
      "id": "...",
      "patient": {
        "UHID": "UH2025001",
        "name": "Jane Doe",
        "bedNumber": "A-101"
      },
      "medicine": {
        "name": "Paracetamol",
        "mg": 500,
        "quantity": 10
      },
      "wardBoy": {
        "name": "Tom Ward",
        "phone": "9876543212"
      },
      "deliveryStatus": "Delivered",
      "deliveredAt": "2025-12-25T10:25:00Z"
    }
  }
}
```

**Validation:**
- ✅ Verifies OTP matches
- ✅ Checks OTP not expired
- ✅ Ensures nurse is assigned nurse
- ✅ Prevents duplicate verification
- ✅ Updates delivery status to "Delivered"

#### 2. Resend OTP
```http
POST /api/verify-delivery/:transactionId/resend-otp
Authorization: Bearer <token>
```

#### 3. Return Medicine
```http
PUT /api/verify-delivery/:transactionId/return
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Patient refused medicine"
}
```

#### 4. Get Pending Verifications (Nurse)
```http
GET /api/verify-delivery/pending
Authorization: Bearer <token>
```

---

## 🔒 Security Features

### 1. JWT Authentication
- Token-based authentication
- Role-based authorization
- Token expiry (7 days default)

### 2. Password Security
- Bcrypt hashing (10 salt rounds)
- Password never exposed in responses

### 3. API Security
- Helmet.js for HTTP headers
- CORS enabled
- Rate limiting (100 requests per 10 minutes)
- NoSQL injection prevention
- Input validation

### 4. OTP System
- 4-digit OTP for ward boy deliveries
- 15-minute expiry
- One-time use
- Resend capability

---

## 📊 Database Models

All models are in the `models/` directory:
- **Patient** - UHID indexed
- **Staff** - Role-based access
- **Inventory** - Barcode indexed
- **StockInward** - Approval workflow
- **Prescription** - Medicine tracking
- **Transaction** - Delivery tracking with OTP

---

## 🧪 Testing the API

### Using cURL

**1. Register a StoreKeeper:**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Store Keeper",
    "phone": "9876543210",
    "role": "StoreKeeper",
    "password": "password123"
  }'
```

**2. Add Stock:**
```bash
curl -X POST http://localhost:5000/api/stock-in \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "barcode": "MED123456",
    "qtyReceived": 100,
    "unitPrice": 5.50,
    "mrName": "Mr. Sales Rep",
    "invoiceNumber": "INV001"
  }'
```

**3. Check Stock:**
```bash
curl http://localhost:5000/api/check-stock \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📁 Project Structure

```
IHPMS/
├── config/
│   └── database.js          # MongoDB connection
├── controllers/
│   ├── authController.js    # Authentication logic
│   ├── stockController.js   # Stock-in endpoint
│   ├── inventoryController.js # Check-stock endpoint
│   ├── medicineController.js # Issue-medicine endpoint
│   └── deliveryController.js # Verify-delivery endpoint
├── middleware/
│   ├── auth.js              # JWT authentication & authorization
│   ├── errorHandler.js      # Global error handler
│   └── asyncHandler.js      # Async error wrapper
├── models/
│   ├── Patient.js
│   ├── Staff.js
│   ├── Inventory.js
│   ├── StockInward.js
│   ├── Prescription.js
│   ├── Transaction.js
│   └── index.js
├── routes/
│   ├── auth.js
│   ├── stockInward.js       # POST /stock-in
│   ├── checkStock.js        # GET /check-stock
│   ├── issueMedicine.js     # POST /issue-medicine
│   └── verifyDelivery.js    # PUT /verify-delivery
├── utils/
│   ├── jwt.js               # JWT utilities
│   └── otp.js               # OTP generation
├── .env.example
├── server.js                # Main entry point
└── package.json
```

---

## 🚦 Error Handling

All errors return consistent format:
```json
{
  "success": false,
  "error": "Error message here"
}
```

**Common Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Server Error

---

## 📝 License

ISC

---

## 👨‍💻 Support

For issues or questions, please contact the development team.
