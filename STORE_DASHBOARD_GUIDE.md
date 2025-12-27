# Store Dashboard - Medicine Issue Feature

## Overview
The Store Dashboard has been upgraded with comprehensive patient medicine handling capabilities. Store managers can now search for patients, view prescriptions, issue medicines, and generate receipts.

## Features Implemented

### 1. Patient Search
- **Search by Patient ID**: Enter patient ID (e.g., PT-0001) for exact match
- **Search by Name**: Search patients by first or last name
- **Active Admission Check**: Automatically loads active admission for found patient
- **Real-time validation**: Warns if no active admission exists

### 2. Patient Information Display
- Patient ID, Name, Admission ID
- Age/Gender, Department, Admission Date
- Admission status badge (ADMITTED, TREATMENT)

### 3. Prescription Integration
- **Read-Only Access**: Store managers can view but not modify prescriptions
- **Prescription Details**:
  - Medicine name
  - Dosage information
  - Prescribed quantity
  - Prescription date
- **Auto-load**: Prescription automatically fetched when patient is found

### 4. Medicine Issue System
- **Quantity Control**:
  - Input field for quantity to issue
  - Maximum limit: prescribed quantity
  - Cannot over-issue medicines
- **Pricing**:
  - Manual price entry per medicine
  - Auto-calculation of total price per medicine
  - Grand total calculation
- **Validation**:
  - Must enter both quantity and price
  - Prevents issuing without prescription
- **Issue Button**: Disabled until at least one medicine has quantity and price entered

### 5. Medicine Issue History
- **Daily Log**: Shows all medicines issued for the current admission
- **Details Displayed**:
  - Issue date
  - Medicine name
  - Quantity issued
  - Amount charged
  - Issued by (store manager name)
- **Auto-refresh**: Updates after each issue

### 6. Receipt Generation
- **Professional Receipt**: Hospital-branded receipt with logo
- **Receipt Contents**:
  - Hospital name and details
  - Unique receipt number
  - Issue date
  - Patient details (ID, name, admission ID, department)
  - Medicine table (name, quantity, price, total)
  - Grand total amount
  - Issued by information
  - Billing note
- **Print Functionality**: One-click print
- **PDF-ready**: Formatted for printing

### 7. Billing Integration (CRITICAL)
- **Automatic Update**: Medicine charges automatically added to patient admission
- **Staff Dashboard Reflection**: Medicine costs appear in Staff Dashboard billing
- **Discharge Inclusion**: Medicine charges included in final discharge bill
- **Real-time Sync**: Immediate update to billing system

### 8. Security & Audit
- **Role-Based Access**: Only admin and store managers can access
- **Read-Only Prescriptions**: Store managers cannot modify prescriptions
- **Audit Logging**: All medicine issues logged with timestamp and user
- **Receipt Tracking**: Unique receipt numbers for accountability

## API Endpoints

### Patient Search
```
GET /api/patients/search?patientId=PT-0001
GET /api/patients/search?name=John
```

### Get Patient Admissions
```
GET /api/patients/:patientId/admissions
```

### Get Prescription
```
GET /api/prescriptions/:admissionId
```

### Issue Medicines
```
POST /api/store/issue-medicines
Body: {
  patientId: "...",
  admissionId: "ADM-2024-00001",
  prescriptionId: "...",
  medicines: [
    {
      medicineId: "...",
      medicineName: "Paracetamol",
      quantity: 10,
      price: 5.50,
      totalPrice: 55.00,
      dosage: "500mg",
      frequency: "1-1-1"
    }
  ],
  totalAmount: 55.00,
  issuedBy: "store_manager",
  issueDate: "2024-01-15T10:30:00.000Z"
}
```

### Get Medicine History
```
GET /api/store/medicine-history/:admissionId
```

## Database Schema

### MedicineIssue Model
```javascript
{
  patientId: ObjectId (ref: Patient),
  admissionId: String,
  prescriptionId: String,
  medicines: [{
    medicineId: String,
    medicineName: String,
    quantity: Number,
    price: Number,
    totalPrice: Number,
    dosage: String,
    frequency: String
  }],
  totalAmount: Number,
  issuedBy: String,
  issueDate: Date,
  receiptNumber: String (unique),
  timestamps: true
}
```

### Admission Model Updates
Added fields:
```javascript
{
  totalBilling: Number,
  medicineCharges: [{
    date: Date,
    medicines: [{...}],
    totalAmount: Number,
    receiptNumber: String,
    issuedBy: String
  }]
}
```

## User Workflow

### Typical Store Manager Workflow:
1. **Search Patient**: Enter Patient ID or Name
2. **Review Details**: Check patient information and admission status
3. **View Prescription**: Review doctor's prescription (read-only)
4. **Issue Medicines**:
   - Enter quantity for each medicine (≤ prescribed quantity)
   - Enter price per unit
   - Verify auto-calculated totals
5. **Submit**: Click "Issue Medicines" button
6. **Receipt**: View generated receipt
7. **Print**: Print receipt for patient records
8. **Close**: Close receipt modal

### Medicine History Review:
- Scroll down to "Medicine Issue History" section
- View all previously issued medicines for this admission
- Check dates, quantities, and amounts
- Verify issued by information

## Error Handling

### Common Errors & Solutions:
1. **"Patient not found"**
   - Verify Patient ID format (PT-XXXX)
   - Check name spelling
   - Ensure patient is registered

2. **"No active admission found"**
   - Patient must be admitted
   - Check admission status in Staff Dashboard

3. **"No prescription found"**
   - Doctor must create prescription first
   - Check with doctor/staff

4. **"Please enter quantity and price"**
   - Enter at least one medicine with quantity > 0 and price > 0

5. **"Failed to issue medicines"**
   - Check network connection
   - Verify authorization
   - Contact system administrator

## Important Notes

### For Store Managers:
- ✅ Always verify prescription before issuing
- ✅ Do not over-issue medicines beyond prescribed quantity
- ✅ Enter accurate prices
- ✅ Print receipt for patient records
- ✅ Keep receipt copy for audit

### For System Administrators:
- Medicine issue data is stored in `MedicineIssue` collection
- Billing updates are reflected in `Admission.medicineCharges` array
- Receipt numbers are unique and auto-generated
- Audit logs are created for every medicine issue

### For Developers:
- Frontend: `frontend/src/pages/StoreDashboard.jsx`
- Backend Routes: `routes/store.js`
- Backend Controller: `controllers/storeController.js`
- Models: `models/MedicineIssue.js`, `models/Admission.js` (updated)
- Authorization: 'admin', 'store' roles required

## Testing Checklist

- [ ] Search patient by ID
- [ ] Search patient by name
- [ ] View patient information
- [ ] View prescription
- [ ] Enter medicine quantities
- [ ] Enter medicine prices
- [ ] Verify total calculation
- [ ] Issue medicines
- [ ] View receipt
- [ ] Print receipt
- [ ] Check medicine history
- [ ] **CRITICAL**: Verify billing update in Staff Dashboard
- [ ] **CRITICAL**: Verify medicine charges in discharge bill
- [ ] Test with no active admission
- [ ] Test with no prescription
- [ ] Test over-issue prevention
- [ ] Test role-based access

## Future Enhancements (Optional)

1. **Auto-pricing**: Fetch medicine prices from inventory automatically
2. **Barcode Scanning**: Scan medicine barcodes for faster entry
3. **Batch Issue**: Issue multiple prescriptions at once
4. **Stock Integration**: Automatically update inventory on medicine issue
5. **Return Management**: Handle medicine returns from patients
6. **Reports**: Generate daily/monthly medicine issue reports
7. **Notifications**: Send SMS/email receipt to patient
8. **Digital Signature**: Store manager digital signature on receipt

## Support

For issues or questions:
- Check API logs: `server.js` console
- Check frontend console for errors
- Verify user roles and permissions
- Contact system administrator
