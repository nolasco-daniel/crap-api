import bcrypt from 'bcryptjs/dist/bcrypt';

export function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getOTPExpiryTime() {
  return new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
}

export async function hashOTP(otpCode) {
  const saltRounds = 10;
  return await bcrypt.hash(otpCode, saltRounds);
}