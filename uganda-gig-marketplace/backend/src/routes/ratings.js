const express = require('express');
const router = express.Router();
const ratingController = require('../controllers/ratingController');
const { body, param } = require('express-validator');
const authMiddleware = require('../middleware/auth');

// Validation rules
const submitRatingValidation = [
  body('overall_rating').isFloat({ min: 1, max: 5 }),
  body('category_ratings.quality_of_work').isFloat({ min: 1, max: 5 }),
  body('category_ratings.punctuality').isFloat({ min: 1, max: 5 }),
  body('category_ratings.professionalism').isFloat({ min: 1, max: 5 }),
  body('category_ratings.value_for_money').isFloat({ min: 1, max: 5 }),
  body('category_ratings.communication').isFloat({ min: 1, max: 5 }),
  body('review_text').optional().trim().isLength({ max: 1000 }),
  body('would_recommend').optional().isBoolean(),
  body('images').optional().isArray()
];

/**
 * @route   POST /api/v1/jobs/:job_id/rating
 * @desc    Submit a rating and review for a worker
 * @access  Private (Client only)
 */
router.post('/jobs/:job_id/rating',
  authMiddleware,
  param('job_id').isMongoId(),
  submitRatingValidation,
  ratingController.submitRating
);

/**
 * @route   GET /api/v1/workers/:worker_id/ratings
 * @desc    Get worker ratings summary with time-decay algorithm
 * @access  Public
 */
router.get('/workers/:worker_id/ratings',
  param('worker_id').isMongoId(),
  query('limit').optional().isInt({ min: 1, max: 20 }),
  ratingController.getWorkerRatings
);

/**
 * @route   POST /api/v1/reviews/:review_id/respond
 * @desc    Worker responds to a review
 * @access  Private (Worker only)
 */
router.post('/reviews/:review_id/respond',
  authMiddleware,
  param('review_id').isMongoId(),
  body('response_text').trim().isLength({ max: 500 }),
  ratingController.respondToReview
);

/**
 * @route   POST /api/v1/reviews/:review_id/helpful
 * @desc    Mark a review as helpful
 * @access  Private
 */
router.post('/reviews/:review_id/helpful',
  authMiddleware,
  param('review_id').isMongoId(),
  ratingController.markHelpful
);

module.exports = router;
