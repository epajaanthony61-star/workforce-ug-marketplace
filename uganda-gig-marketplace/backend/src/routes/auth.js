const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { body } = require('express-validator');
const authMiddleware = require('../middleware/auth');

// Validation rules
const registerWorkerValidation = [
  body('phone_number')
    .matches(/^\+256\d{9}$/)
    .withMessage('Phone number must be in format +256XXXXXXXXX'),
  body('full_name').trim().notEmpty().withMessage('Full name is required'),
  body('national_id_number')
    .optional()
    .matches(/^[A-Z]{2}\d{10}$/)
    .withMessage('Invalid National ID format'),
  body('skills').isArray({ min: 1 }).withMessage('At least one skill is required'),
  body('location.latitude').isFloat({ min: -90, max: 90 }),
  body('location.longitude').isFloat({ min: -180, max: 180 }),
  body('hourly_rate').isFloat({ min: 0 }),
  body('mobile_money_number').matches(/^\+256\d{9}$/),
  body('mobile_money_provider').isIn(['MTN', 'AIRTEL', 'AFRICELL'])
];

const registerClientValidation = [
  body('phone_number')
    .matches(/^\+256\d{9}$/)
    .withMessage('Phone number must be in format +256XXXXXXXXX'),
  body('full_name').trim().notEmpty().withMessage('Full name is required'),
  body('location.latitude').isFloat({ min: -90, max: 90 }),
  body('location.longitude').isFloat({ min: -180, max: 180 })
];

const verifyPhoneValidation = [
  body('phone_number').matches(/^\+256\d{9}$/),
  body('otp_code').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
];

/**
 * @route   POST /api/v1/auth/register/worker
 * @desc    Register a new worker
 * @access  Public
 */
router.post('/register/worker', registerWorkerValidation, authController.registerWorker);

/**
 * @route   POST /api/v1/auth/register/client
 * @desc    Register a new client
 * @access  Public
 */
router.post('/register/client', registerClientValidation, authController.registerClient);

/**
 * @route   POST /api/v1/auth/verify-phone
 * @desc    Verify phone number with OTP
 * @access  Public
 */
router.post('/verify-phone', verifyPhoneValidation, authController.verifyPhone);

/**
 * @route   POST /api/v1/auth/resend-otp
 * @desc    Resend OTP code
 * @access  Public
 */
router.post('/resend-otp', authController.resendOTP);

module.exports = router;
