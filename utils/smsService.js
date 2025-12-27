const twilio = require('twilio');

/**
 * SMS Service for sending OTP via Twilio
 */

let twilioClient = null;

const createTwilioClient = () => {
  if (twilioClient) return twilioClient;

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    console.warn('⚠️ SMS service not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env');
    return null;
  }

  twilioClient = twilio(accountSid, authToken);
  console.log('✅ SMS service (Twilio) initialized');

  return twilioClient;
};

/**
 * Send OTP via SMS using Twilio
 * @param {string} phoneNumber - Recipient phone number (with country code, e.g., +919876543210)
 * @param {string} otp - OTP code
 * @param {string} purpose - Purpose of OTP
 * @returns {Promise<boolean>} Success status
 */
const sendOTPSMS = async (phoneNumber, otp, purpose = 'verification') => {
  try {
    const client = createTwilioClient();

    if (!client) {
      console.log(`📱 [DEV MODE] OTP for ${phoneNumber}: ${otp}`);
      return true; // Allow in development without SMS config
    }

    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    if (!fromNumber) {
      console.error('❌ TWILIO_PHONE_NUMBER not configured');
      console.log(`📱 [FALLBACK] OTP for ${phoneNumber}: ${otp}`);
      return false;
    }

    const messages = {
      password_reset: `Your IHPMS Admin password reset OTP is: ${otp}\n\nValid for 10 minutes. Do not share this code.`,
      account_creation: `Your IHPMS Admin account creation OTP is: ${otp}\n\nValid for 10 minutes. Do not share this code.`,
      verification: `Your IHPMS Admin verification OTP is: ${otp}\n\nValid for 10 minutes.`
    };

    const message = await client.messages.create({
      body: messages[purpose] || messages.verification,
      from: fromNumber,
      to: phoneNumber
    });

    console.log(`✅ SMS sent successfully to ${phoneNumber}. Message SID: ${message.sid}`);
    return true;

  } catch (error) {
    console.error('❌ Failed to send SMS:', error.message);
    // In development, log OTP to console
    console.log(`📱 [FALLBACK] OTP for ${phoneNumber}: ${otp}`);
    return false;
  }
};

/**
 * Alternative: Send OTP via SMS using MSG91 (Popular in India)
 * Uncomment and configure if you prefer MSG91 over Twilio
 */
/*
const axios = require('axios');

const sendOTPviaMSG91 = async (phoneNumber, otp) => {
  try {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    
    if (!authKey || !templateId) {
      console.log(`📱 [DEV MODE] OTP for ${phoneNumber}: ${otp}`);
      return true;
    }

    const response = await axios.get('https://api.msg91.com/api/v5/otp', {
      params: {
        authkey: authKey,
        mobile: phoneNumber,
        otp: otp,
        template_id: templateId
      }
    });

    console.log(`✅ SMS sent via MSG91 to ${phoneNumber}`);
    return true;

  } catch (error) {
    console.error('❌ Failed to send SMS via MSG91:', error.message);
    console.log(`📱 [FALLBACK] OTP for ${phoneNumber}: ${otp}`);
    return false;
  }
};
*/

module.exports = {
  sendOTPSMS,
  // sendOTPviaMSG91 // Uncomment if using MSG91
};
