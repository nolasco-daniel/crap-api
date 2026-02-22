import { generateToken, verifyPassword, hashPassword } from '../middleware/authentication.js';
import bcryptjs from 'bcryptjs';
import { sendOTPEmail } from '../utils/emailService.js';
import { AccountModel } from '../models/account.js';


// CREATE a new admin account with OTP verification
async function createAdmin(req, res) {
  const { email, password } = req.body;
  console.log('Admin created. Sending OTP email...');
  console.log('Request body:', { email, password });
  console.log('Request headers:', req.headers);

  try {
    // Use model to create admin
    const result = await AccountModel.createAdmin(email, password);
    
    console.log('AccountModel result:', result);
    
    if (!result.success) {
      console.error('Model error:', result.error);
      return res.status(400).json({ error: result.error });
    }

    const { user, otpCode } = result.data;

    // Send OTP email
    const emailSent = await sendOTPEmail(email, otpCode);
    if (!emailSent) {
      // If email fails, still create account but let user know
      console.error('Failed to send OTP email during admin creation');
      return res.status(500).json({ 
        message: 'Admin created but email failed. OTP: ' + otpCode,
        admin: {
          id: user.id,
          email: user.email,
          otp: otpCode
        }
      });
    }

    console.log('OTP email sent successfully!');

    res.status(201).json({ 
      message: 'Admin account created successfully. Please check your email for verification code.',
      admin: {
        id: user.id,
        email: user.email,
        email_verified: user.email_verified,
        ...(process.env.NODE_ENV === 'development' && { otp: otpCode })
      }
    });
  } catch (err) {
    console.error('Admin creation error:', err);
    res.status(500).json({ error: 'Failed to create admin account' });
  }
}

// Request OTP for login
async function requestOTP(req, res) {
  const { email } = req.body;

  try {
    // Use model to find user
    const userResult = await AccountModel.findByEmail(email);
    
    if (!userResult.success) {
      if (userResult.error === 'User not found') {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.status(500).json({ error: userResult.error });
    }

    // Generate new OTP and expiry time
    const { generateOTP, getOTPExpiryTime } = await import('../utils/otp.js');
    const otpCode = generateOTP();
    const otpExpiresAt = getOTPExpiryTime();
    
    // Use model to update OTP
    const updateResult = await AccountModel.updateOTP(email, otpCode, otpExpiresAt);
    
    if (!updateResult.success) {
      console.error('Error updating OTP:', updateResult.error);
      return res.status(500).json({ error: 'Failed to generate OTP' });
    }

    // Send OTP via email
    const emailResult = await sendOTPEmail(email, otpCode);
    
    if (!emailResult) {
      return res.status(500).json({ error: 'Failed to send OTP' });
    }

    res.json({ 
      message: 'OTP sent successfully',
      // In development, return OTP for testing
      ...(process.env.NODE_ENV === 'development' && { otp: otpCode })
    });
  } catch (err) {
    console.error('OTP request error:', err);
    res.status(500).json({ error: 'Failed to request OTP' });
  }
}

// Admin login with OTP
async function adminLogin(req, res) {
  const { email, password, otp } = req.body;
  console.log('Login attempt:', { email, password: '***', otp });

  try {
    // Use model to find user
    const userResult = await AccountModel.findByEmail(email);
    console.log('User found:', userResult.success);
    
    if (!userResult.success) {
      if (userResult.error === 'User not found') {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      return res.status(500).json({ error: userResult.error });
    }

    const user = userResult.data;
    console.log('User data:', { id: user.id, email: user.email, hasPassword: !!user.password, hasOTP: !!user.otp_code });

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password);
    console.log('Password valid:', isValidPassword);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if OTP exists and is not expired
    if (!user.otp_code || !user.otp_expires_at) {
      return res.status(401).json({ error: 'No OTP requested. Please request OTP first.' });
    }

    // Check if OTP is expired
    const now = new Date();
    const expiresAt = new Date(user.otp_expires_at);
    console.log('OTP expiry check:', { now, expiresAt, isExpired: now > expiresAt });
    if (now > expiresAt) {
      return res.status(401).json({ error: 'OTP has expired. Please request a new OTP.' });
    }
    
    // Verify OTP using bcryptjs comparison
    const isValidOTP = await bcryptjs.compare(otp, user.otp_code);
    console.log('OTP valid:', isValidOTP);
    if (!isValidOTP) {
      return res.status(401).json({ error: 'Invalid or expired OTP' });
    }

    // Use model to clear OTP
    const clearResult = await AccountModel.clearOTP(email);
    if (!clearResult.success) {
      console.error('Error clearing OTP:', clearResult.error);
    }

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      email: user.email
    });
    
    console.log('Generated token:', token);
    console.log('Token payload:', { id: user.id, email: user.email });
    
    res.json({ 
      message: 'Login successful',
      user: { id: user.id, email: user.email, email_verified: true },
      token 
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
}

// Get dashboard statistics
async function getDashboardStats(req, res) {
  try {
    const result = await AccountModel.getDashboardStats();
    
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }
    
    res.json(result.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
}

export {
  createAdmin,
  requestOTP,
  adminLogin,
  getDashboardStats
};
