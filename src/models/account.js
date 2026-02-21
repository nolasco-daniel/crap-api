import supabase from '../services/supabase.js';
import { hashPassword } from '../middleware/authentication.js';
import { generateOTP, getOTPExpiryTime, hashOTP } from '../utils/otp.js';

export class AccountModel {
  // Create new admin account
  static async createAdmin(email, password) {
    try {
      const hashedPassword = await hashPassword(password);
      const otpCode = generateOTP();
      const otpExpiresAt = getOTPExpiryTime();
      const hashedOTP = await hashOTP(otpCode);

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
        return { success: false, error: error.message };
      }

      return { 
        success: true, 
        data: {
          user: data[0],
          otpCode // Return plain OTP for email sending
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Find user by email
  static async findByEmail(email) {
    try {
      console.log('Searching for email:', email);
      const { data: user, error } = await supabase
        .from('accounts_table')
        .select('*')
        .eq('email', email)
        .single();

      console.log('Supabase query result:', { user, error });

      if (error) {
        console.log('Supabase error:', error);
        if (error.code === 'PGRST116') {
          return { success: false, error: 'User not found' };
        }
        return { success: false, error: error.message };
      }

      return { success: true, data: user };
    } catch (error) {
      console.log('Catch block error:', error);
      return { success: false, error: error.message };
    }
  }

  // Update user OTP
  static async updateOTP(email, otpCode, otpExpiresAt) {
    try {
      const hashedOTP = await hashOTP(otpCode);

      const { error } = await supabase
        .from('accounts_table')
        .update({ 
          otp_code: hashedOTP, 
          otp_expires_at: otpExpiresAt 
        })
        .eq('email', email);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: { otpCode } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Clear OTP after successful verification
  static async clearOTP(email) {
    try {
      const { error } = await supabase
        .from('accounts_table')
        .update({ 
          otp_code: null, 
          otp_expires_at: null,
          email_verified: true 
        })
        .eq('email', email);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Get dashboard statistics
  static async getDashboardStats() {
    try {
      // You can replace this with actual Supabase queries
      const stats = {
        totalUsers: 150,
        activeUsers: 120,
        totalSessions: 23,
        revenue: 5432.10,
        growth: 12.5
      };

      return { success: true, data: stats };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}