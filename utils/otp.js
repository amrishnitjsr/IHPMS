/**
 * Generate 4-digit OTP
 * @returns {string} 4-digit OTP code
 */
const generate4DigitOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

/**
 * Generate 6-digit OTP
 * @returns {string} 6-digit OTP code
 */
const generate6DigitOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Calculate OTP expiry time
 * @param {number} minutes - Minutes until expiry
 * @returns {Date} Expiry date
 */
const getOTPExpiry = (minutes = 15) => {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + minutes);
  return expiry;
};

/**
 * Check if OTP is expired
 * @param {Date} expiryDate - OTP expiry date
 * @returns {boolean} True if expired
 */
const isOTPExpired = (expiryDate) => {
  return new Date() > new Date(expiryDate);
};

module.exports = {
  generate4DigitOTP,
  generate6DigitOTP,
  getOTPExpiry,
  isOTPExpired,
};
