const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { body, param, query } = require('express-validator');
const authMiddleware = require('../middleware/auth');

// Validation rules
const createJobValidation = [
  body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
  body('description').trim().isLength({ min: 20, max: 2000 }).withMessage('Description must be between 20 and 2000 characters'),
  body('category').isIn(['plumbing', 'electrical', 'mechanic', 'tailor', 'carpentry', 'painting', 'masonry', 'cleaning', 'other']),
  body('subcategories').optional().isArray(),
  body('budget.amount').isFloat({ min: 0 }),
  body('location.latitude').isFloat({ min: -90, max: 90 }),
  body('location.longitude').isFloat({ min: -180, max: 180 }),
  body('location.district').trim().notEmpty(),
  body('milestones').optional().isArray()
];

/**
 * @route   POST /api/v1/jobs
 * @desc    Create a new job post
 * @access  Private (Client only)
 */
router.post('/', authMiddleware, createJobValidation, jobController.createJob);

/**
 * @route   GET /api/v1/jobs
 * @desc    Get all jobs with filters
 * @access  Public
 */
router.get('/', jobController.getJobs);

/**
 * @route   GET /api/v1/jobs/:job_id/matches
 * @desc    Get matched workers for a job
 * @access  Public
 */
router.get('/:job_id/matches', 
  param('job_id').isMongoId(),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('radius_km').optional().isFloat({ min: 1, max: 100 }),
  query('min_rating').optional().isFloat({ min: 0, max: 5 }),
  jobController.getMatchedWorkers
);

/**
 * @route   POST /api/v1/jobs/:job_id/apply
 * @desc    Worker applies to a job
 * @access  Private (Worker only)
 */
router.post('/:job_id/apply',
  authMiddleware,
  param('job_id').isMongoId(),
  body('proposed_amount').isFloat({ min: 0 }),
  body('estimated_duration_hours').optional().isFloat({ min: 0 }),
  jobController.applyToJob
);

module.exports = router;
