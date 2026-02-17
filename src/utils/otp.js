const bcrypt = require('bcrypt');

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getOTPExpiryTime() {
  return new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
}

async function hashOTP(otpCode) {
  const saltRounds = 10;
  return await bcrypt.hash(otpCode, saltRounds);
}

module.exports = {
  generateOTP,
  getOTPExpiryTime,
  hashOTP
};
