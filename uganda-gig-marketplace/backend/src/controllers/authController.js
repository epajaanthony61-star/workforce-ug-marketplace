const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const NodeCache = require('node-cache');
const axios = require('axios');
const logger = require('../utils/logger');

// Cache for OTP codes (5 minutes TTL)
const otpCache = new NodeCache({ stdTTL: 300 });

/**
 * Generate and send OTP via SMS
 */
const sendOTP = async (phoneNumber) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Store OTP in cache
  otpCache.set(phoneNumber, otp);
  
  // In production, integrate with Africa's Talking or similar SMS service
  try {
    await axios.post(
      process.env.AFRICAS_TALKING_SMS_URL,
      {
        to: phoneNumber,
        message: `Your Uganda Gig Marketplace verification code is: ${otp}. Valid for 5 minutes.`
      },
      {
        headers: {
          'apikey': process.env.AFRICAS_TALKING_API_KEY
        }
      }
    );
    logger.info(`OTP sent to ${phoneNumber}`);
  } catch (error) {
    logger.error(`Failed to send OTP: ${error.message}`);
    // In development, log OTP to console
    if (process.env.NODE_ENV === 'development') {
      console.log(`DEV MODE - OTP for ${phoneNumber}: ${otp}`);
    }
  }
  
  return otp;
};

/**
 * Register a new worker
 */
exports.registerWorker = async (req, res) => {
  try {
    const {
      phone_number,
      full_name,
      national_id_number,
      date_of_birth,
      gender,
      skills,
      location,
      hourly_rate,
      currency,
      availability,
      portfolio_images,
      mobile_money_number,
      mobile_money_provider
    } = req.body;
    
    // Check if user already exists
    let user = await User.findOne({ phone_number });
    
    if (user) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'USER_EXISTS',
          message: 'User with this phone number already exists'
        }
      });
    }
    
    // Create user
    user = new User({
      phone_number,
      full_name,
      user_type: 'worker',
      national_id_number,
      date_of_birth,
      gender,
      location,
      nin_verification_status: 'pending'
    });
    
    await user.save();
    
    // Create worker profile
    const workerProfile = new WorkerProfile({
      user: user._id,
      skills,
      categories: skills.map(s => {
        if (s.includes('plumb')) return 'plumbing';
        if (s.includes('electr')) return 'electrical';
        if (s.includes('mechan')) return 'mechanic';
        if (s.includes('tailor')) return 'tailor';
        return 'other';
      }),
      hourly_rate,
      currency: currency || 'UGX',
      availability: availability || 'available',
      portfolio_images: portfolio_images || [],
      mobile_money_number,
      mobile_money_provider,
      verified: false
    });
    
    await workerProfile.save();
    
    // Send OTP for phone verification
    await sendOTP(phone_number);
    
    // Calculate profile completion
    let profileCompletion = 60;
    if (national_id_number) profileCompletion += 10;
    if (portfolio_images && portfolio_images.length > 0) profileCompletion += 15;
    if (skills && skills.length >= 3) profileCompletion += 15;
    
    res.status(201).json({
      success: true,
      message: 'Worker registration initiated. OTP sent for phone verification.',
      data: {
        user_id: user._id,
        phone_number: user.phone_number,
        verification_status: 'pending_phone',
        nin_verification_status: 'pending',
        profile_completion: Math.min(profileCompletion, 100),
        next_steps: ['verify_phone', 'upload_nin_document', 'complete_profile']
      }
    });
    
  } catch (error) {
    logger.error(`Worker registration error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'REGISTRATION_ERROR',
        message: 'Failed to register worker'
      }
    });
  }
};

/**
 * Register a new client
 */
exports.registerClient = async (req, res) => {
  try {
    const {
      phone_number,
      full_name,
      user_type,
      location,
      preferred_contact_method
    } = req.body;
    
    // Check if user already exists
    let user = await User.findOne({ phone_number });
    
    if (user) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'USER_EXISTS',
          message: 'User with this phone number already exists'
        }
      });
    }
    
    // Create user
    user = new User({
      phone_number,
      full_name,
      user_type: user_type || 'client',
      location,
      phone_verified: false
    });
    
    await user.save();
    
    // Send OTP for phone verification
    await sendOTP(phone_number);
    
    // Calculate profile completion
    let profileCompletion = 70;
    if (location && location.address) profileCompletion += 15;
    if (preferred_contact_method) profileCompletion += 15;
    
    res.status(201).json({
      success: true,
      message: 'Client registration successful. OTP sent for verification.',
      data: {
        user_id: user._id,
        phone_number: user.phone_number,
        verification_status: 'pending_phone',
        profile_completion: Math.min(profileCompletion, 100)
      }
    });
    
  } catch (error) {
    logger.error(`Client registration error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'REGISTRATION_ERROR',
        message: 'Failed to register client'
      }
    });
  }
};

/**
 * Verify phone number with OTP
 */
exports.verifyPhone = async (req, res) => {
  try {
    const { phone_number, otp_code } = req.body;
    
    // Get stored OTP
    const storedOTP = otpCache.get(phone_number);
    
    if (!storedOTP) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'OTP_EXPIRED',
          message: 'OTP has expired. Please request a new one.'
        }
      });
    }
    
    if (storedOTP !== otp_code) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_OTP',
          message: 'Invalid OTP code'
        }
      });
    }
    
    // Update user
    const user = await User.findOneAndUpdate(
      { phone_number },
      { 
        phone_verified: true,
        otp_code: null,
        otp_expires_at: null,
        last_active: new Date()
      },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        }
      });
    }
    
    // Remove OTP from cache
    otpCache.del(phone_number);
    
    // Generate JWT tokens
    const accessToken = jwt.sign(
      { userId: user._id, phone: user.phone_number },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
    
    const refreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET + '_refresh',
      { expiresIn: '30d' }
    );
    
    res.status(200).json({
      success: true,
      message: 'Phone number verified successfully',
      data: {
        user_id: user._id,
        verification_status: 'phone_verified',
        access_token: accessToken,
        refresh_token: refreshToken
      }
    });
    
  } catch (error) {
    logger.error(`Phone verification error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'VERIFICATION_ERROR',
        message: 'Failed to verify phone number'
      }
    });
  }
};

/**
 * Resend OTP
 */
exports.resendOTP = async (req, res) => {
  try {
    const { phone_number } = req.body;
    
    const user = await User.findOne({ phone_number });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        }
      });
    }
    
    await sendOTP(phone_number);
    
    res.status(200).json({
      success: true,
      message: 'OTP resent successfully'
    });
    
  } catch (error) {
    logger.error(`Resend OTP error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'OTP_SEND_ERROR',
        message: 'Failed to resend OTP'
      }
    });
  }
};
