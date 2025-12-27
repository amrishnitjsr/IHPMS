# Walk-in Patient Feature - Complete Guide

## Overview
The Walk-in Patient feature allows store managers to quickly create temporary patient records for pharmacy-only transactions (customers who come directly to the pharmacy without hospital admission).

## ✅ Feature Status: **FULLY IMPLEMENTED**

---

## How It Works

### 1. **Creating Walk-in Patients**
**Location:** Store Manager Dashboard → "Walk-in Patient" button

**Steps:**
1. Store Manager clicks **"Walk-in Patient"** button (green button with user icon)
2. Modal opens with form:
   - **Patient Name*** (Required)
   - **Mobile Number** (Optional)
   - Note explaining this is for pharmacy-only transactions
3. Click **"Create & Continue"**
4. System creates temporary patient record with:
   - Unique Patient ID: `WALK-{timestamp}-{random}`
   - Patient Type: `walk-in`
   - Status: `Registered`
   - Default DOB: 2000-01-01
   - Gender: Other
   - Address: "Walk-in Customer"

### 2. **Issuing Medicines to Walk-in Patients**
**After creating walk-in patient:**

1. Patient automatically selected in medicine issue form
2. Admission Status shows: **"Walk-in"**
3. Store Manager can:
   - Add medicines manually (no prescription needed)
   - Enter medicine name, dosage, days, quantity, price
   - Auto-calculate Issue QTY (dosage × days)
   - Auto-calculate total price (quantity × price)
4. Generate bill with payment details:
   - Payment Mode (Cash/Card/UPI)
   - Discount (optional)
   - Amount Paid
   - Due Amount (if partial payment)
   - Payment Status (Paid/Partial/Unpaid)
5. Click **"Issue Medicine & Generate Bill"**

### 3. **Medicine Issued Records**
**Location:** Store Manager Dashboard → "Medicine Issued Records" tab

**Features:**
- All walk-in medicine issues appear in the records table
- Issue Type badge shows: **"Walk-in"** (gray badge)
- Patient Name and ID displayed
- Bill details (Receipt Number, Bill Number)
- Amount, Payment Status, Payment Mode
- Filter by Issue Type: Select "Walk-in" to see only walk-in transactions
- Search by Patient ID/Name, Receipt Number, Bill Number
- Date range filtering
- View detailed bill with print option

### 4. **Admin Dashboard Visibility**
**What Admin Can See:**
- ✅ All walk-in medicine issues in "Medicine Issued Records"
- ✅ Walk-in patient count in daily statistics
- ✅ Walk-in revenue in financial reports
- ✅ Complete billing history with walk-in filter
- ✅ Audit trail of walk-in transactions

**What Staff Dashboard CANNOT See:**
- ❌ Walk-in patient records (not shared with staff)
- ❌ Walk-in medicine issues (staff only see admitted patients)
- ✅ Staff dashboard only shows:
  - Admitted patients
  - Post-discharge patients
  - Pharmacy-only prescriptions (from admitted patients)

---

## Database Schema

### Patient Record (Walk-in)
```javascript
{
  patientId: "WALK-1703774123456-789",
  firstName: "burmalika",
  lastName: "Walk-in",
  mobileNumber: "09118841006" or "N/A",
  patientType: "walk-in",
  status: "Registered",
  dateOfBirth: "2000-01-01",
  gender: "Other",
  bloodGroup: "Unknown",
  address: "Walk-in Customer"
}
```

### Medicine Issue Record (Walk-in)
```javascript
{
  patientId: "WALK-1703774123456-789",
  admissionId: null,
  prescriptionId: null,
  issueType: "walk-in",
  medicines: [
    {
      medicineId: null,
      medicineName: "Paracetamol 500mg",
      quantity: 10,
      price: 5.00,
      totalPrice: 50.00,
      dosage: "1",
      frequency: "TID (3 times/day)"
    }
  ],
  totalAmount: 50.00,
  discount: 5.00,
  finalAmount: 45.00,
  paymentMode: "Cash",
  amountPaid: 45.00,
  dueAmount: 0.00,
  paymentStatus: "paid",
  issuedBy: "Store Manager Name",
  receiptNumber: "MED-20231228-1234",
  billNumber: "BILL-20231228-1234",
  issueDate: "2023-12-28T10:30:00Z"
}
```

---

## API Endpoints

### Create Walk-in Patient
```http
POST /api/store/walk-in-patient
Authorization: Bearer {token}
Content-Type: application/json

{
  "firstName": "burmalika",
  "lastName": "Walk-in",
  "mobileNumber": "09118841006"
}

Response:
{
  "success": true,
  "message": "Walk-in patient created successfully",
  "patient": { ...patientData }
}
```

### Issue Medicine (Walk-in)
```http
POST /api/store/issue-medicines
Authorization: Bearer {token}
Content-Type: application/json

{
  "patientId": "WALK-1703774123456-789",
  "admissionId": null,
  "prescriptionId": null,
  "issueType": "walk-in",
  "medicines": [...],
  "totalAmount": 50.00,
  "issuedBy": "Store Manager",
  "paymentDetails": {
    "paymentMode": "Cash",
    "discount": 0,
    "finalAmount": 50.00,
    "amountPaid": 50.00,
    "dueAmount": 0,
    "paymentStatus": "paid"
  }
}
```

### Get All Medicine Issues (with walk-in filter)
```http
GET /api/store/all-medicine-issues?issueType=walk-in&page=1&limit=10
Authorization: Bearer {token}

Response:
{
  "success": true,
  "count": 5,
  "pagination": {...},
  "data": [...]
}
```

---

## Access Control

### Store Manager (`role: 'store'`)
- ✅ Create walk-in patients
- ✅ Issue medicines to walk-in patients
- ✅ View all walk-in medicine records
- ✅ Generate bills and receipts
- ✅ Print walk-in bills

### Admin (`role: 'admin'`)
- ✅ All Store Manager permissions
- ✅ View walk-in statistics in dashboard
- ✅ Access complete walk-in transaction history
- ✅ Monitor walk-in revenue
- ✅ Audit walk-in transactions

### Staff (`role: 'staff'`)
- ❌ Cannot create walk-in patients
- ❌ Cannot see walk-in records
- ✅ Only see admitted/discharged patients

---

## UI Components

### 1. Walk-in Patient Button
**Location:** `StoreDashboard.jsx` line 703
- Green button with User icon
- Opens walk-in patient creation modal

### 2. Walk-in Patient Modal
**Location:** `StoreDashboard.jsx` lines 1422-1489
- Patient Name input (required)
- Mobile Number input (optional)
- Blue note about pharmacy-only transactions
- "Create & Continue" button
- "Cancel" button

### 3. Walk-in Badge
**Location:** `MedicineIssuedRecords.jsx` line 188
- Gray badge with "Walk-in" label
- Displayed in Issue Type column

### 4. Medicine Issue Form
**Location:** `StoreDashboard.jsx`
- Automatically loads after walk-in patient creation
- Shows "Walk-in" admission status
- Manual medicine entry form
- Payment details section
- Bill generation

---

## User Flow Example

### Scenario: Customer walks into pharmacy to buy medicines

**Step 1:** Store Manager Dashboard
- Store Manager logged in
- Clicks **"Walk-in Patient"** button

**Step 2:** Create Patient
- Enters name: "burmalika"
- Enters mobile: "09118841006" (optional)
- Clicks **"Create & Continue"**

**Step 3:** Patient Auto-Selected
- System creates patient with ID: `WALK-1703774123456-789`
- Patient automatically selected
- Admission Status: "Walk-in"

**Step 4:** Add Medicines
- Click **"+ Add Manual Medicine"**
- Enter: Paracetamol 500mg, Dosage: 1, Days: 10
- System auto-calculates: Issue QTY = 10
- Enter Price: ₹5
- System auto-calculates: Total = ₹50

**Step 5:** Generate Bill
- Click **"Issue Medicine & Generate Bill"**
- Payment Modal opens
- Select: Payment Mode = Cash
- Amount Paid: ₹50
- Payment Status: Paid
- Click **"Confirm & Issue"**

**Step 6:** Bill Generated
- Receipt Number: MED-20231228-1234
- Bill Number: BILL-20231228-1234
- Success message with print option

**Step 7:** View Records
- Go to "Medicine Issued Records" tab
- See walk-in transaction in table
- Gray badge shows "Walk-in"
- Filter by "Walk-in" to see all walk-in transactions

---

## Key Benefits

### For Store Manager
- ✅ Quick customer service (no lengthy registration)
- ✅ Simple medicine issuing without prescriptions
- ✅ Immediate bill generation
- ✅ Complete transaction tracking
- ✅ Payment flexibility (Cash/Card/UPI)

### For Admin
- ✅ Complete visibility of pharmacy-only sales
- ✅ Walk-in revenue tracking
- ✅ Financial reports include walk-in data
- ✅ Audit trail for walk-in transactions

### For Hospital
- ✅ Separate walk-in records from admitted patients
- ✅ Clean data segregation
- ✅ Better analytics (admitted vs walk-in revenue)
- ✅ Compliance and record-keeping

---

## Important Notes

1. **No Prescription Required:** Walk-in patients don't need prescriptions, medicines are added manually
2. **Temporary Records:** Walk-in patients are temporary pharmacy records, not hospital admissions
3. **Unique Patient IDs:** Each walk-in gets unique ID starting with "WALK-"
4. **Payment Required:** All walk-in transactions must have payment details
5. **Admin Visibility:** Only Admin and Store Manager can see walk-in records
6. **Staff Isolated:** Staff dashboard doesn't show walk-in patients
7. **Bill Printing:** All walk-in bills can be printed like regular bills
8. **Search & Filter:** Walk-in records fully searchable and filterable

---

## Testing Checklist

- [x] Create walk-in patient with name only
- [x] Create walk-in patient with name and mobile
- [x] Issue single medicine to walk-in patient
- [x] Issue multiple medicines to walk-in patient
- [x] Generate bill with full payment (Paid)
- [x] Generate bill with partial payment (Partial)
- [x] Generate bill with no payment (Unpaid)
- [x] View walk-in record in Medicine Issued Records
- [x] Filter records by "Walk-in" type
- [x] Search walk-in patient by ID
- [x] Search walk-in patient by name
- [x] Print walk-in bill
- [x] Admin can see walk-in statistics
- [x] Staff dashboard doesn't show walk-in records

---

## Files Involved

### Backend
- `controllers/storeController.js` (lines 667-700) - createWalkInPatient
- `controllers/storeController.js` (lines 360-520) - issueMedicines
- `routes/store.js` (line 49) - POST /walk-in-patient route
- `models/Patient.js` - Patient schema with patientType field
- `models/MedicineIssue.js` - MedicineIssue schema with issueType field

### Frontend
- `pages/StoreDashboard.jsx` (lines 49-51, 531-570, 1422-1489) - Walk-in UI
- `components/MedicineIssuedRecords.jsx` (line 188) - Walk-in badge
- `components/MedicineIssuedRecords.jsx` (line 293) - Walk-in filter option

---

## Conclusion

The Walk-in Patient feature is **fully implemented and operational**. Store Managers can create walk-in patient records, issue medicines, generate bills, and track all transactions. Admin has complete visibility while Staff dashboard remains isolated from walk-in records as per requirements.

**✅ Feature Complete - Ready for Production Use**
