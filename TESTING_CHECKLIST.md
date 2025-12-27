# Store Dashboard - Quick Testing Guide

## Pre-Testing Setup

### 1. Ensure Server is Running
```bash
node server.js
```

### 2. Ensure Frontend is Running
```bash
cd frontend
npm start
```

### 3. Login as Store Manager
- Username: (your store manager username)
- Password: (your store manager password)
- Role: Store Manager

## Testing Steps

### ✅ Test 1: Patient Search by ID
1. Navigate to Store Dashboard
2. Select "Patient ID" from dropdown
3. Enter a valid Patient ID (e.g., PT-0001)
4. Click "Search" button

**Expected Result**:
- Patient information appears
- Admission details displayed
- Prescription loaded (if exists)

### ✅ Test 2: Patient Search by Name
1. Select "Patient Name" from dropdown
2. Enter patient name
3. Click "Search"

**Expected Result**:
- Patient found and details displayed

### ✅ Test 3: View Prescription
1. After patient loaded
2. Scroll to "Prescription & Medicine Issue" section

**Expected Result**:
- Table shows all prescribed medicines
- Dosage, frequency, prescribed quantity visible
- Prescription date shown

### ✅ Test 4: Issue Medicines
1. In prescription table, enter quantity in "Issue Qty" column
2. Enter price in "Price/Unit" column
3. Verify total auto-calculates
4. Click "Issue Medicines" button

**Expected Result**:
- Success toast message
- Receipt modal appears
- Medicine history updates

### ✅ Test 5: Receipt Display
**Check Receipt Contains**:
- [ ] Hospital name and logo
- [ ] Unique receipt number
- [ ] Issue date
- [ ] Patient ID and name
- [ ] Admission ID
- [ ] Department
- [ ] Medicine table (name, quantity, price, total)
- [ ] Grand total
- [ ] Issued by name
- [ ] Billing note

### ✅ Test 6: Print Receipt
1. In receipt modal, click "Print Receipt" button

**Expected Result**:
- Print dialog opens
- Receipt formatted for printing

### ✅ Test 7: Medicine History
1. After issuing medicines, scroll to "Medicine Issue History"

**Expected Result**:
- Table shows issued medicines
- Columns: Date, Medicine, Quantity, Amount, Issued By

### ✅ Test 8: Clear Search
1. Click "Clear" button

**Expected Result**:
- All patient data cleared
- Search form reset
- Back to initial state

## Critical Tests

### ⭐ Test 9: Billing Integration (MOST IMPORTANT)
1. Issue medicines from Store Dashboard
2. Open new tab/window
3. Login as Staff/Doctor
4. Navigate to Staff Dashboard
5. Find the same patient
6. Check billing details

**Expected Result**:
- Medicine charges appear in patient billing
- Total billing updated
- Medicine charges itemized

### ⭐ Test 10: Discharge Bill
1. After issuing medicines
2. Discharge the patient (as staff/doctor)
3. Check discharge summary

**Expected Result**:
- Medicine charges included in final bill
- Total billing reflects medicine costs

## Validation Tests

### ❌ Test 11: Over-Issue Prevention
1. Load patient with prescription
2. Try to enter quantity > prescribed quantity
3. Try to issue

**Expected Result**:
- Quantity capped at prescribed amount
- Cannot over-issue

### ❌ Test 12: No Active Admission
1. Search for discharged patient
2. Observe warning message

**Expected Result**:
- "No active admission found" warning

### ❌ Test 13: No Prescription
1. Search patient with no prescription
2. Observe warning message

**Expected Result**:
- "No prescription found" warning

### ❌ Test 14: Empty Issue
1. Load prescription
2. Don't enter any quantity or price
3. Try to click "Issue Medicines"

**Expected Result**:
- Button disabled
- Cannot submit

## Edge Case Tests

### Test 15: Multiple Medicines
1. Load prescription with 5+ medicines
2. Issue all medicines with different quantities
3. Verify total calculation

**Expected Result**:
- All totals calculated correctly
- Grand total accurate

### Test 16: Partial Issue
1. Load prescription with 5 medicines
2. Issue only 2 medicines
3. Check receipt

**Expected Result**:
- Receipt shows only issued medicines
- Total reflects only issued items

### Test 17: Same Patient Multiple Issues
1. Issue medicines for a patient
2. Clear search
3. Search same patient again
4. Issue more medicines
5. Check medicine history

**Expected Result**:
- History shows both issues
- Separate entries with different dates/times

## Performance Tests

### Test 18: Search Response Time
1. Search patient
2. Measure time to load

**Expected**: < 2 seconds

### Test 19: Issue Response Time
1. Issue medicines
2. Measure time to complete

**Expected**: < 3 seconds

### Test 20: Receipt Generation Time
1. After issuing, measure receipt display time

**Expected**: Instant (< 1 second)

## Security Tests

### Test 21: Role-Based Access
1. Logout
2. Login as different role (e.g., nurse)
3. Try to access Store Dashboard

**Expected**: Denied or limited access

### Test 22: Prescription Read-Only
1. In prescription view, check for edit buttons

**Expected**: No edit/delete buttons visible

## Browser Tests

### Test 23: Cross-Browser Compatibility
Test in:
- [ ] Chrome
- [ ] Firefox
- [ ] Edge
- [ ] Safari (if available)

**Expected**: Works in all browsers

### Test 24: Mobile Responsiveness
1. Open on mobile device or resize browser
2. Test all features

**Expected**: UI adapts to screen size

## Data Integrity Tests

### Test 25: Database Verification
After issuing medicines, check database:

```javascript
// MedicineIssue collection
db.medicineissues.find({ admissionId: "ADM-2024-00001" })

// Admission medicineCharges
db.admissions.findOne({ admissionId: "ADM-2024-00001" }, { medicineCharges: 1, totalBilling: 1 })
```

**Expected**:
- MedicineIssue record created
- Admission.medicineCharges array updated
- Admission.totalBilling increased

### Test 26: Receipt Number Uniqueness
1. Issue medicines multiple times
2. Check all receipt numbers

**Expected**: All receipt numbers unique

## Final Checklist

Before marking complete:
- [ ] All 26 tests passed
- [ ] No console errors
- [ ] No server errors
- [ ] **Billing integration verified**
- [ ] Receipt prints correctly
- [ ] Medicine history accurate
- [ ] Audit logs created
- [ ] Role-based access working

## Issues Log

| Test | Status | Issue | Fix |
|------|--------|-------|-----|
|      |        |       |     |

## Sign-Off

**Tester Name**: _______________
**Date**: _______________
**Status**: ☐ Pass  ☐ Fail  ☐ Needs Review

**Notes**:
_______________________________________________
_______________________________________________
_______________________________________________

## Next Steps After Testing

If all tests pass:
1. ✅ Mark feature as complete
2. ✅ Train store managers
3. ✅ Deploy to production
4. ✅ Monitor for issues

If tests fail:
1. ❌ Document issues
2. ❌ Fix bugs
3. ❌ Re-test
4. ❌ Repeat until pass
