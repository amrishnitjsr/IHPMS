# Email & Mobile OTP for Admin Password Recovery

## ✅ Implementation Complete!

Your system now supports **Email and SMS OTP** for:
- ✉️ Admin Password Reset
- 🔐 Admin Account Creation
- 📱 Mobile OTP via Twilio
- 📧 Email OTP via SMTP/Gmail

---

## 🎯 Quick Setup (5 Minutes)

### 1. Configure Your .env File

Copy `.env.example` to `.env` and add your credentials:

```bash
cp .env.example .env
```

**Minimum Required (for testing):**
```env
# Admin credentials for verification
ADMIN_EMAIL=admin@yourhospital.com
ADMIN_MOBILE=+919876543210

# Email OTP (Gmail)
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password

# Hospital name (appears in emails)
HOSPITAL_NAME=Your Hospital Name
```

### 2. Get Gmail App Password

1. Enable 2FA: https://myaccount.google.com/security
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Select **Mail** → **Other** → Name it "IHPMS"
4. Copy the 16-character password (no spaces)
5. Paste into `SMTP_PASS` in `.env`

### 3. Test It!

**Frontend Route:** `http://localhost:3000/admin-recovery`

**Test Flow:**
1. Select **Email** or **Mobile**
2. Enter your admin email/phone
3. Click **Send OTP**
4. Check your email/console for OTP code
5. Enter 6-digit OTP
6. Create new admin password

---

## 📋 Features Implemented

### Backend Services

✅ **Email Service** ([utils/emailService.js](d:\projects\IHPMS\utils\emailService.js))
- Professional HTML email templates
- Responsive design
- Security warnings
- Confirmation emails after password reset

✅ **SMS Service** ([utils/smsService.js](d:\projects\IHPMS\utils\smsService.js))
- Twilio integration (international)
- MSG91 support (India) - commented, ready to use
- Automatic fallback to console in dev mode

✅ **Controller Updates** ([controllers/adminRecoveryController.js](d:\projects\IHPMS\controllers\adminRecoveryController.js))
- Integrated email/SMS services
- Enhanced security logging
- Automatic service detection
- Graceful fallback if services unavailable

### Security Features

✅ **OTP Security**
- 6-digit random OTP
- 10-minute expiration
- Maximum 5 attempts
- Auto-cleanup of expired OTPs

✅ **Verification Flow**
- Step 1: Verify admin email/mobile
- Step 2: Verify OTP code
- Step 3: Create new admin account

✅ **Audit Logging**
- All OTP attempts logged
- Unauthorized attempts tracked
- Success/failure logging

---

## 🧪 Development Mode

**Without Email/SMS Configuration:**

The system works perfectly in development! OTP codes are logged to the console:

```bash
⚠️ Email service not configured. Set SMTP_USER and SMTP_PASS in .env
📧 [DEV MODE] OTP for admin@hospital.com: 456789

⚠️ SMS service not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env
📱 [DEV MODE] OTP for +919876543210: 123456
```

This lets you test the full flow without setting up external services!

---

## 📱 SMS Setup (Optional)

### Option 1: Twilio (Recommended for International)

**Free Trial:** $15 credit (~100-150 SMS)

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+15551234567
```

**Setup:**
1. Sign up: https://www.twilio.com/try-twilio
2. Get credentials from: https://console.twilio.com/
3. Get trial phone number
4. Verify recipient numbers (trial only)

### Option 2: MSG91 (Popular in India)

**More affordable for India:** ₹0.15-0.25 per SMS

```env
MSG91_AUTH_KEY=your_auth_key
MSG91_TEMPLATE_ID=your_template_id
```

**Setup:**
1. Sign up: https://msg91.com/
2. Complete KYC
3. Create SMS template
4. Uncomment MSG91 code in `utils/smsService.js`

---

## 📧 Email Examples

### OTP Email Preview

```
┌─────────────────────────────────────┐
│   🏥 IHPMS Hospital                 │
│   Admin Account Recovery            │
├─────────────────────────────────────┤
│                                     │
│  OTP Verification Code              │
│                                     │
│  Your OTP Code:                     │
│  ┌───────────────┐                 │
│  │   4 5 6 7 8 9  │                │
│  └───────────────┘                 │
│                                     │
│  ⚠️ Security Notice:                │
│  • Valid for 10 minutes             │
│  • Never share this code            │
│  • Maximum 5 attempts allowed       │
│                                     │
└─────────────────────────────────────┘
```

### Confirmation Email

After successful password reset:

```
✅ Password Reset Successful

Hello admin,

Your admin password has been successfully reset.

If you did not make this change, contact your 
system administrator immediately.
```

---

## 🔐 API Endpoints

### Step 1: Verify Identity & Send OTP

```http
POST /api/admin-recovery/verify-identity
Content-Type: application/json

{
  "verificationType": "email",  // or "mobile"
  "value": "admin@hospital.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent to your email",
  "verificationToken": "a1b2c3..."
}
```

### Step 2: Verify OTP

```http
POST /api/admin-recovery/verify-otp
Content-Type: application/json

{
  "verificationToken": "a1b2c3...",
  "otp": "456789"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully"
}
```

### Step 3: Create New Admin Account

```http
POST /api/admin-recovery/recreate-admin
Content-Type: application/json

{
  "verificationToken": "a1b2c3...",
  "username": "admin",
  "password": "NewSecurePassword123!",
  "email": "admin@hospital.com",
  "phone": "+919876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Admin account created successfully",
  "admin": {
    "id": "...",
    "username": "admin",
    "email": "admin@hospital.com",
    "role": "admin"
  }
}
```

---

## 🐛 Troubleshooting

### Email Not Received?

1. **Check spam folder** - First-time emails often go to spam
2. **Verify credentials** - Make sure SMTP_USER and SMTP_PASS are correct
3. **Check console** - OTP is logged if email fails
4. **Gmail blocks** - Use App Password, not regular password
5. **Port blocked** - Try port 465 with `secure: true`

### SMS Not Received?

1. **Check phone format** - Must include country code: `+919876543210`
2. **Verify number** - Twilio trial requires phone verification
3. **Check balance** - Ensure Twilio account has credits
4. **Check console** - OTP is logged if SMS fails

### Mongoose Index Warnings?

✅ **Fixed!** Moved `unique: true` from schema field to index definition in [MedicineIssue.js](d:\projects\IHPMS\models\MedicineIssue.js)

---

## 📊 Cost Estimates

| Service | Free Tier | Paid Pricing |
|---------|-----------|--------------|
| **Gmail** | 100/day | Free |
| **SendGrid** | 100/day | $19.95/mo (40K) |
| **Twilio SMS** | $15 trial | $0.0075/SMS (US) |
| **MSG91** | KYC credits | ₹0.15-0.25/SMS |

**Recommendation:** Start with Gmail (free) + development mode, upgrade to SendGrid/Twilio when in production.

---

## 🚀 Next Steps

1. ✅ **Basic Setup** - Configure `.env` with admin email
2. ✅ **Email OTP** - Set up Gmail App Password
3. ⏳ **SMS OTP** (Optional) - Configure Twilio/MSG91
4. ⏳ **Production** - Use SendGrid + Twilio for reliability
5. ⏳ **Redis** - Move OTP store from memory to Redis
6. ⏳ **Audit Logs** - Connect to audit trail system

---

## 📚 Documentation

- **Setup Guide:** [EMAIL_SMS_OTP_SETUP.md](d:\projects\IHPMS\EMAIL_SMS_OTP_SETUP.md)
- **Email Service:** [utils/emailService.js](d:\projects\IHPMS\utils\emailService.js)
- **SMS Service:** [utils/smsService.js](d:\projects\IHPMS\utils\smsService.js)
- **Controller:** [controllers/adminRecoveryController.js](d:\projects\IHPMS\controllers\adminRecoveryController.js)
- **Frontend:** [pages/OTPVerification.jsx](d:\projects\IHPMS\frontend\src\pages\OTPVerification.jsx)

---

## ✨ What's Working Now

✅ OTP generation (6-digit)  
✅ Email sending with HTML templates  
✅ SMS sending via Twilio  
✅ Development mode (console fallback)  
✅ Rate limiting (5 attempts max)  
✅ Auto-expiry (10 minutes)  
✅ Security logging  
✅ Mongoose index warnings fixed  
✅ Password confirmation emails  

---

**Need help?** Check [EMAIL_SMS_OTP_SETUP.md](d:\projects\IHPMS\EMAIL_SMS_OTP_SETUP.md) for detailed setup instructions!
