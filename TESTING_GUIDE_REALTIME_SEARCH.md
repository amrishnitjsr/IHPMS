# Real-time Patient Search - Testing Guide

## Quick Start Testing

### Prerequisites
1. ✅ Backend server running on port 5000
2. ✅ Frontend server running on port 3000
3. ✅ MongoDB database connected
4. ✅ Test data: At least 5 patients (some admitted, some registered)
5. ✅ Login credentials for store manager

## Test Scenarios

### Test 1: Dashboard Load ⚡
**Steps**:
1. Login as store manager
2. Navigate to Store Dashboard
3. Wait for patient list to load

**Expected**:
- ✅ Loading spinner appears briefly
- ✅ Patient count summary shows: "Total: X (Y Admitted, Z Registered)"
- ✅ Empty state message: "Start typing to search patients"
- ✅ No errors in browser console

**Pass Criteria**: All patients loaded within 2 seconds

---

### Test 2: Real-time Search by Name 🔍
**Steps**:
1. Type "John" in search box (do NOT press Enter)
2. Observe results update immediately
3. Try typing "Jo" - see results narrow down

**Expected**:
- ✅ Results filter AS YOU TYPE (no delay)
- ✅ All patients with "John" in first or last name appear
- ✅ Patient count updates
- ✅ No API calls in Network tab (after initial load)

**Pass Criteria**: Filtering happens < 100ms after keystroke

---

### Test 3: Search by Patient ID 🆔
**Steps**:
1. Clear search box
2. Type a patient ID (e.g., "PT-0001")
3. Try partial ID (e.g., "PT-00")

**Expected**:
- ✅ Exact match appears
- ✅ Partial matches work (PT-00 shows PT-0001, PT-0002, etc.)
- ✅ Results update in real-time

**Pass Criteria**: Both exact and partial ID matching work

---

### Test 4: Admission Status Display 🏥
**Steps**:
1. Search for patients
2. Observe the status badges and icons

**Expected**:
- ✅ Admitted patients have:
  - Green "ADMITTED" badge
  - UserCheck icon (✓ in circle)
  - Ward and Bed info shown
  - Admission ID visible
  - Cursor changes to pointer on hover
- ✅ Registered patients have:
  - Gray "REGISTERED" badge
  - User icon (simple person)
  - No ward/bed info
  - Warning: "Not Admitted - Cannot issue medicines"
  - Cursor shows "not-allowed"

**Pass Criteria**: Clear visual distinction between admitted and registered

---

### Test 5: Select Admitted Patient ✅
**Steps**:
1. Search for an admitted patient
2. Click on the patient card
3. Observe what happens

**Expected**:
- ✅ Patient details section appears
- ✅ Prescription loads (if available)
- ✅ Medicine history loads
- ✅ Search box clears
- ✅ Patient list hides
- ✅ Success toast: "Patient record loaded successfully"
- ✅ Medicine table ready for issuing

**Pass Criteria**: All patient data loads successfully

---

### Test 6: Try to Select Registered Patient ❌
**Steps**:
1. Search for a registered patient (gray badge)
2. Try to click on the card

**Expected**:
- ✅ Warning toast appears: "Patient is not currently admitted. Cannot issue medicines."
- ✅ Patient details do NOT load
- ✅ Card shows visual disabled state
- ✅ Nothing breaks or errors

**Pass Criteria**: System prevents issuing medicines to non-admitted patients

---

### Test 7: Clear Selection 🔄
**Steps**:
1. Select an admitted patient (so details load)
2. Click "Clear Selection" button
3. Observe the reset

**Expected**:
- ✅ Patient details panel disappears
- ✅ Search box clears
- ✅ Patient list reappears (showing all)
- ✅ Can immediately search for another patient

**Pass Criteria**: Clean reset to search state

---

### Test 8: Empty Search Results 📭
**Steps**:
1. Type a nonsense search term (e.g., "ZZZZZZ")
2. Verify no patients match

**Expected**:
- ✅ Message appears: "No patient found"
- ✅ Suggestion: "Try a different search term"
- ✅ AlertCircle icon shown
- ✅ Patient count shows: "0 results"

**Pass Criteria**: Clear feedback when no matches

---

### Test 9: Refresh Patient List 🔁
**Steps**:
1. Load dashboard
2. Wait for patients to load
3. Click "Refresh List" button

**Expected**:
- ✅ Loading spinner appears
- ✅ Patient list reloads
- ✅ Success toast: "Loaded X patients successfully"
- ✅ Count updates if data changed
- ✅ Search state resets

**Pass Criteria**: Fresh data loaded successfully

---

### Test 10: Issue Medicines Flow 💊
**Steps**:
1. Search and select an admitted patient
2. Enter quantity and price for medicines
3. Click "Issue Medicines"
4. Verify receipt generation

**Expected**:
- ✅ Receipt modal appears
- ✅ All details correct (patient, medicines, prices)
- ✅ Medicine history updates
- ✅ Can print receipt
- ✅ Issued quantities reset to 0
- ✅ Can search for next patient

**Pass Criteria**: Complete medicine issuing workflow works end-to-end

---

## Performance Tests

### Test P1: Large Dataset Performance 📊
**Setup**: Create 100+ patients in database

**Steps**:
1. Load Store Dashboard
2. Type rapidly in search box
3. Monitor browser performance

**Expected**:
- ✅ Initial load < 3 seconds
- ✅ Filtering remains instant (< 100ms)
- ✅ No UI freezing or lag
- ✅ Smooth scrolling in patient list
- ✅ Memory usage stable

**Pass Criteria**: Smooth performance with large dataset

---

### Test P2: Network Efficiency 🌐
**Steps**:
1. Open browser DevTools → Network tab
2. Load Store Dashboard
3. Type in search box multiple times
4. Count API calls

**Expected**:
- ✅ Initial load: 2 API calls (patients + admissions)
- ✅ During search: 0 additional API calls
- ✅ On selection: 2 API calls (prescription + history)
- ✅ Total for complete flow: < 5 API calls

**Pass Criteria**: Minimal API calls, no redundant requests

---

## Edge Cases

### Edge Case 1: No Patients in Database
**Expected**: "Start typing to search patients" with empty list

### Edge Case 2: No Active Admissions
**Expected**: All patients show as "Registered" status

### Edge Case 3: API Failure
**Expected**: Error toast, ability to retry with refresh button

### Edge Case 4: Network Disconnected
**Expected**: Graceful error message, no crashes

### Edge Case 5: Patient with No Prescription
**Expected**: Warning toast, can still view patient but no medicines to issue

---

## Browser Compatibility Tests

### Test on:
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Edge (latest)
- [ ] Safari (latest)

**All features should work identically**

---

## Regression Tests

### Verify these still work:
- [ ] Patient selection
- [ ] Prescription loading
- [ ] Medicine issuing
- [ ] Price calculation
- [ ] Receipt generation
- [ ] Print functionality
- [ ] Medicine history display
- [ ] Billing integration
- [ ] Audit trail logging

---

## Security Tests

### Test S1: Unauthorized Access
**Steps**: Try to access `/api/store/admissions` without authentication

**Expected**: 401 Unauthorized

### Test S2: Wrong Role
**Steps**: Login as 'staff' role, try to access Store Dashboard

**Expected**: 403 Forbidden or redirected

### Test S3: Token Expiry
**Steps**: Wait for token to expire, try to search

**Expected**: Redirect to login page

---

## Acceptance Criteria Summary

### ✅ Must Pass:
1. Real-time filtering works without button clicks
2. Admitted vs Registered distinction clear
3. Only admitted patients selectable
4. All patient data loads correctly
5. Medicine issuing workflow complete
6. No excessive API calls
7. Performance acceptable with 100+ patients
8. No console errors
9. No security vulnerabilities
10. Works on all major browsers

### ✅ Nice to Have:
- Smooth animations
- Helpful error messages
- Quick load times
- Responsive design

---

## Test Results Template

```
Test Date: _______________
Tester: _______________
Environment: Development / Production

| Test ID | Test Name | Status | Notes |
|---------|-----------|--------|-------|
| Test 1  | Dashboard Load | ✅ / ❌ | |
| Test 2  | Search by Name | ✅ / ❌ | |
| Test 3  | Search by ID | ✅ / ❌ | |
| Test 4  | Status Display | ✅ / ❌ | |
| Test 5  | Select Admitted | ✅ / ❌ | |
| Test 6  | Select Registered | ✅ / ❌ | |
| Test 7  | Clear Selection | ✅ / ❌ | |
| Test 8  | Empty Results | ✅ / ❌ | |
| Test 9  | Refresh List | ✅ / ❌ | |
| Test 10 | Issue Medicines | ✅ / ❌ | |
| Test P1 | Performance | ✅ / ❌ | |
| Test P2 | Network Efficiency | ✅ / ❌ | |

Overall Status: PASS / FAIL
```

---

## Bug Reporting Template

If you find issues, report using this format:

```markdown
**Bug Title**: [Brief description]

**Test ID**: [e.g., Test 2]

**Steps to Reproduce**:
1. 
2. 
3. 

**Expected Behavior**:
[What should happen]

**Actual Behavior**:
[What actually happened]

**Screenshots**:
[Attach if relevant]

**Browser**: Chrome / Firefox / Edge / Safari
**Version**: [Browser version]

**Console Errors**:
[Copy any errors from console]

**Priority**: High / Medium / Low
```

---

## Quick Smoke Test (2 minutes)

For rapid verification:

1. **Load** → Dashboard loads, patients appear
2. **Search** → Type name, see instant results
3. **Select** → Click admitted patient, details load
4. **Issue** → Enter qty/price, click issue, receipt appears
5. **Clear** → Click clear, back to search

If all 5 steps pass → Basic functionality working ✅

---

**Testing Complete?** 

- [ ] All tests executed
- [ ] Results documented
- [ ] Bugs reported (if any)
- [ ] Feature approved for deployment

---

**Need Help?** Check REAL_TIME_PATIENT_SEARCH.md for detailed documentation
