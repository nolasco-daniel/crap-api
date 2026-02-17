const { generateToken, verifyPassword, hashPassword } = require('../middleware/authentication');
const { generateOTP, getOTPExpiryTime, hashOTP } = require('../utils/otp');
const { sendOTPEmail } = require('../utils/emailService');
const supabase = require('../services/supabase');


// CREATE a new admin account with OTP verification
async function createAdmin(req, res) {
  const { email, password } = req.body;
  console.log('Admin created. Sending OTP email...');

  try {
    // Hash the password before storing
    const hashedPassword = await hashPassword(password);
    
    // Generate OTP and expiry time
    const otpCode = generateOTP();
    const otpExpiresAt = getOTPExpiryTime();
    
    // Hash the OTP
    const hashedOTP = await hashOTP(otpCode);

    console.log('Creating admin account...');

    // Insert into Supabase with OTP verification fields
    const { data, error } = await supabase
      .from('accounts_table')
      .insert([{ 
        email, 
        password: hashedPassword,
        email_verified: true,
        otp_code: hashedOTP,
        otp_expires_at: otpExpiresAt
      }])
      .select();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(400).json({ error: error.message });
    }


    // Send OTP email
    const emailSent = await sendOTPEmail(email, otpCode);
    if (!emailSent) {
      // If email fails, still create account but let user know
      console.error('Failed to send OTP email during admin creation');
      return res.status(500).json({ 
        message: 'Admin created but email failed. OTP: ' + otpCode,
        admin: {
          id: data[0].id,
          email: data[0].email,
          otp: otpCode
        }
      });
    }

    console.log('OTP email sent successfully!');

    res.status(201).json({ 
      message: 'Admin account created successfully. Please check your email for verification code.',
      admin: {
        id: data[0].id,
        email: data[0].email,
        email_verified: data[0].email_verified,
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
    // Find user by email in Supabase
    const { data: user, error } = await supabase
      .from('accounts_table')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.status(500).json({ error: error.message });
    }

    // Generate new OTP and expiry time
    const otpCode = generateOTP();
    const otpExpiresAt = getOTPExpiryTime();
    
    // Hash the OTP
    const hashedOTP = await hashOTP(otpCode);

    // Update user with new OTP
    const { error: updateError } = await supabase
      .from('accounts_table')
      .update({ 
        otp_code: hashedOTP, 
        otp_expires_at: otpExpiresAt 
      })
      .eq('email', email);

    if (updateError) {
      console.error('Error updating OTP:', updateError);
      return res.status(500).json({ error: 'Failed to generate OTP' });
    }

    // Send OTP via email (send plain OTP, not hashed)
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

  try {
    // Find user by email in Supabase
    const { data: user, error } = await supabase
      .from('accounts_table')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      return res.status(500).json({ error: error.message });
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if OTP exists and is not expired
    if (!user.otp_code || !user.otp_expires_at) {
      return res.status(401).json({ error: 'No OTP requested. Please request OTP first.' });
    }

    // Check if OTP is expired
    if (new Date() > new Date(user.otp_expires_at)) {
      return res.status(401).json({ error: 'OTP has expired. Please request a new OTP.' });
    }

    // Import bcrypt for OTP verification
    const bcrypt = require('bcrypt');
    
    // Verify OTP using bcrypt comparison
    const isValidOTP = await bcrypt.compare(otp, user.otp_code);
    if (!isValidOTP) {
      return res.status(401).json({ error: 'Invalid or expired OTP' });
    }

    // Clear OTP after successful verification
    await supabase
      .from('accounts_table')
      .update({ 
        otp_code: null, 
        otp_expires_at: null,
        email_verified: true 
      })
      .eq('email', email);

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      email: user.email
    });
    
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
    const stats = {
      totalUsers: 150,
      activeUsers: 120,
      totalSessions: 23,
      revenue: 5432.10,
      growth: 12.5
    };
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
}



module.exports = {
  createAdmin,
  requestOTP,
  adminLogin,
  getDashboardStats
};
