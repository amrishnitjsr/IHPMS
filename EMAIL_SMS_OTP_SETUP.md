# Email & SMS OTP Setup Guide

## Overview
This guide will help you configure email and SMS OTP functionality for admin password recovery and account creation in IHPMS.

## 📧 Email OTP Setup (Using Gmail)

### Step 1: Enable 2-Factor Authentication
1. Go to your Google Account: https://myaccount.google.com/
2. Click **Security** in the left menu
3. Under "Signing in to Google", click **2-Step Verification**
4. Follow the prompts to enable 2FA

### Step 2: Generate App Password
1. Go to: https://myaccount.google.com/apppasswords
2. Select app: **Mail**
3. Select device: **Other (Custom name)** → Enter "IHPMS Hospital"
4. Click **Generate**
5. Copy the 16-character password (e.g., `abcd efgh ijkl mnop`)

### Step 3: Configure .env File
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=abcdefghijklmnop  # No spaces in the 16-character password
HOSPITAL_NAME=Your Hospital Name
```

### Alternative Email Providers

#### Outlook/Hotmail
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

#### Yahoo
```env
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_USER=your-email@yahoo.com
SMTP_PASS=your-app-password  # Generate at: https://login.yahoo.com/account/security
```

#### SendGrid (Recommended for Production)
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key  # From: https://app.sendgrid.com/settings/api_keys
```

---

## 📱 SMS OTP Setup

### Option 1: Twilio (International - Recommended)

#### Step 1: Create Twilio Account
1. Go to: https://www.twilio.com/try-twilio
2. Sign up for a free trial (includes $15 credit)
3. Verify your phone number

#### Step 2: Get Credentials
1. From Twilio Console: https://console.twilio.com/
2. Copy your **Account SID**
3. Copy your **Auth Token**
4. Get a phone number:
   - Trial: Click "Get a Trial Number"
   - Production: Buy a number from **Phone Numbers → Buy a Number**

#### Step 3: Configure .env File
```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+15551234567  # Your Twilio number
```

#### Twilio Trial Limitations
- Can only send to verified phone numbers
- Messages include "Sent from your Twilio trial account"
- To remove limitations: Add payment method and upgrade

#### Verify Phone Numbers (Trial Only)
1. Go to: https://console.twilio.com/us1/develop/phone-numbers/manage/verified
2. Click **Add a new number**
3. Enter phone number with country code (e.g., +919876543210)
4. Verify with SMS code

---

### Option 2: MSG91 (Popular in India)

#### Step 1: Create MSG91 Account
1. Go to: https://msg91.com/
2. Sign up for free account
3. Complete KYC verification (required in India)

#### Step 2: Get Credentials & Create Template
1. From Dashboard, copy your **Auth Key**
2. Create SMS Template:
   - Go to **SMS → Templates**
   - Click **Create Template**
   - Template Name: `admin_otp`
   - Template Content: `Your IHPMS Admin OTP is ##OTP##. Valid for 10 minutes. Do not share.`
   - Submit for approval (takes 1-2 hours)
3. Note your **Sender ID** (e.g., `IHPMS`)

#### Step 3: Update smsService.js
Uncomment the MSG91 section in `utils/smsService.js`:

```javascript
// Replace the existing sendOTPSMS with this:
const sendOTPSMS = sendOTPviaMSG91;
```

#### Step 4: Configure .env File
```env
MSG91_AUTH_KEY=your_auth_key_here
MSG91_TEMPLATE_ID=your_template_id
MSG91_SENDER_ID=IHPMS
```

---

## 🧪 Testing in Development Mode

If you haven't configured email/SMS services yet, the system will automatically:
1. Log OTP codes to the server console
2. Allow OTP verification to proceed
3. Show warnings in logs

**Example Console Output:**
```
⚠️ Email service not configured. Set SMTP_USER and SMTP_PASS in .env
📧 [DEV MODE] OTP for admin@hospital.com: 123456
```

---

## 🔐 Security Best Practices

### For Email
- ✅ Use App Passwords, never your actual email password
- ✅ Enable 2FA on your email account
- ✅ Use a dedicated email for hospital notifications
- ✅ Rotate App Passwords periodically (every 6 months)

### For SMS
- ✅ Never commit Auth Tokens to version control
- ✅ Use environment variables for all credentials
- ✅ Monitor usage to prevent abuse
- ✅ Implement rate limiting (already done in controller)

### General
- ✅ OTP expires in 10 minutes
- ✅ Maximum 5 verification attempts
- ✅ Expired OTPs are automatically cleaned every minute
- ✅ Use HTTPS in production

---

## 📋 Verification Checklist

### Email OTP
- [ ] SMTP credentials configured in `.env`
- [ ] Email service initializes without errors
- [ ] Test email received successfully
- [ ] OTP code displays correctly in email
- [ ] Email styling renders properly

### SMS OTP
- [ ] Twilio/MSG91 credentials configured in `.env`
- [ ] SMS service initializes without errors
- [ ] Test SMS received successfully
- [ ] Phone numbers include country code (e.g., +91)
- [ ] Trial numbers verified (if using Twilio trial)

---

## 🚀 Quick Start Commands

### 1. Install Dependencies
```bash
npm install nodemailer twilio
```

### 2. Create .env File
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Test Email Service
```javascript
// In Node.js console or temporary test file
const { sendOTPEmail } = require('./utils/emailService');
sendOTPEmail('your-test-email@gmail.com', '123456', 'verification');
```

### 4. Test SMS Service
```javascript
// In Node.js console or temporary test file
const { sendOTPSMS } = require('./utils/smsService');
sendOTPSMS('+919876543210', '123456', 'verification');
```

---

## 🐛 Troubleshooting

### Email Issues

**Error: "Invalid login: 535-5.7.8 Username and Password not accepted"**
- Solution: Make sure you're using an App Password, not your regular password
- Verify 2FA is enabled

**Error: "connect ETIMEDOUT"**
- Solution: Check if port 587 is blocked by firewall
- Try port 465 with `secure: true`

**Emails go to Spam**
- Solution: Use SendGrid or AWS SES for production
- Add SPF, DKIM records to your domain

### SMS Issues

**Error: "The number +91XXXXXXXXXX is unverified"**
- Solution: Verify the number in Twilio Console → Phone Numbers → Verified Caller IDs

**Error: "Authenticate"**
- Solution: Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are correct
- Ensure no extra spaces in .env file

**SMS not delivered**
- Solution: Check phone number format includes country code (+91 for India)
- Verify Twilio account has sufficient balance

---

## 💰 Cost Estimates

### Twilio Pricing (as of 2024)
- **SMS in India**: ₹0.40 - ₹0.60 per message
- **SMS in USA**: $0.0075 per message
- **Free Trial**: $15 credit (~100-150 SMS in India)

### MSG91 Pricing
- **Transactional SMS**: ₹0.15 - ₹0.25 per SMS
- **Free Credits**: Available after KYC

### Email
- **Gmail**: Free for low volume (<100/day)
- **SendGrid**: Free tier: 100 emails/day
- **AWS SES**: $0.10 per 1000 emails

---

## 📞 Support

### Twilio Support
- Docs: https://www.twilio.com/docs
- Console: https://console.twilio.com/
- Help: https://support.twilio.com/

### MSG91 Support
- Docs: https://docs.msg91.com/
- Dashboard: https://control.msg91.com/
- Support: support@msg91.com

### Email Provider Support
- Gmail: https://support.google.com/mail/
- SendGrid: https://sendgrid.com/docs/
- Outlook: https://support.microsoft.com/outlook

---

## 🎯 Next Steps

After setup:
1. Test OTP flow from frontend
2. Configure admin recovery credentials in `.env`
3. Test forgot password flow
4. Set up audit logging for OTP attempts
5. Consider moving OTP store to Redis for production

---

**Note**: Keep your `.env` file secure and never commit it to version control!
