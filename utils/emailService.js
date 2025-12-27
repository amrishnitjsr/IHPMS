const nodemailer = require('nodemailer');

/**
 * Email Service for sending OTP via email
 */

// Create reusable transporter
let transporter = null;

const createTransporter = () => {
  if (transporter) return transporter;

  const config = {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS, // For Gmail, use App Password
    },
  };

  // Validate configuration
  if (!config.auth.user || !config.auth.pass) {
    console.warn('⚠️ Email service not configured. Set SMTP_USER and SMTP_PASS in .env');
    return null;
  }

  transporter = nodemailer.createTransport(config);
  
  // Verify connection
  transporter.verify((error, success) => {
    if (error) {
      console.error('❌ Email service verification failed:', error.message);
    } else {
      console.log('✅ Email service ready');
    }
  });

  return transporter;
};

/**
 * Send OTP via email
 * @param {string} email - Recipient email address
 * @param {string} otp - OTP code
 * @param {string} purpose - Purpose of OTP (e.g., 'password_reset', 'account_creation')
 * @returns {Promise<boolean>} Success status
 */
const sendOTPEmail = async (email, otp, purpose = 'verification') => {
  try {
    const mail = createTransporter();
    
    if (!mail) {
      console.log(`📧 [DEV MODE] OTP for ${email}: ${otp}`);
      return true; // Allow in development without email config
    }

    const subjects = {
      password_reset: 'Admin Password Reset - OTP Verification',
      account_creation: 'Admin Account Creation - OTP Verification',
      verification: 'Admin Verification - OTP'
    };

    const mailOptions = {
      from: `"${process.env.HOSPITAL_NAME || 'IHPMS Hospital'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: subjects[purpose] || subjects.verification,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .otp-box { background: white; border: 2px dashed #667eea; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
            .otp-code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
            .footer { text-align: center; color: #888; font-size: 12px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🏥 ${process.env.HOSPITAL_NAME || 'IHPMS Hospital'}</h1>
              <p>Admin Account ${purpose === 'password_reset' ? 'Recovery' : 'Verification'}</p>
            </div>
            <div class="content">
              <h2>OTP Verification Code</h2>
              <p>You have requested to ${purpose === 'password_reset' ? 'reset your admin password' : 'create/verify your admin account'}.</p>
              
              <div class="otp-box">
                <p style="margin: 0 0 10px 0; color: #666;">Your OTP Code:</p>
                <div class="otp-code">${otp}</div>
              </div>

              <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                  <li>This OTP is valid for <strong>10 minutes</strong></li>
                  <li>Never share this code with anyone</li>
                  <li>If you didn't request this, please ignore this email</li>
                  <li>Maximum 5 attempts allowed</li>
                </ul>
              </div>

              <p style="margin-top: 20px;">If you have any questions, please contact your system administrator.</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
              <p>&copy; ${new Date().getFullYear()} ${process.env.HOSPITAL_NAME || 'IHPMS Hospital'}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await mail.sendMail(mailOptions);
    console.log(`✅ Email sent successfully to ${email}. Message ID: ${info.messageId}`);
    return true;

  } catch (error) {
    console.error('❌ Failed to send email:', error.message);
    // In development, log OTP to console
    console.log(`📧 [FALLBACK] OTP for ${email}: ${otp}`);
    return false;
  }
};

/**
 * Send password reset confirmation email
 * @param {string} email - Recipient email address
 * @param {string} username - Admin username
 * @returns {Promise<boolean>} Success status
 */
const sendPasswordResetConfirmation = async (email, username) => {
  try {
    const mail = createTransporter();
    if (!mail) return true;

    const mailOptions = {
      from: `"${process.env.HOSPITAL_NAME || 'IHPMS Hospital'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Admin Password Reset Successful',
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #28a745;">✅ Password Reset Successful</h2>
            <p>Hello <strong>${username}</strong>,</p>
            <p>Your admin password has been successfully reset.</p>
            <p>If you did not make this change, please contact your system administrator immediately.</p>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 12px;">
              This is an automated message. Please do not reply to this email.<br>
              &copy; ${new Date().getFullYear()} ${process.env.HOSPITAL_NAME || 'IHPMS Hospital'}
            </p>
          </div>
        </body>
        </html>
      `
    };

    await mail.sendMail(mailOptions);
    console.log(`✅ Password reset confirmation sent to ${email}`);
    return true;

  } catch (error) {
    console.error('❌ Failed to send confirmation email:', error.message);
    return false;
  }
};

module.exports = {
  sendOTPEmail,
  sendPasswordResetConfirmation,
};
