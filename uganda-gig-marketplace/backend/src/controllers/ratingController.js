const Review = require('../models/Review');
const WorkerProfile = require('../models/WorkerProfile');
const Job = require('../models/Job');
const logger = require('../utils/logger');

/**
 * Submit a rating and review for a worker
 */
exports.submitRating = async (req, res) => {
  try {
    const { job_id } = req.params;
    const {
      overall_rating,
      category_ratings,
      review_text,
      would_recommend,
      images
    } = req.body;
    
    const raterId = req.user.userId;
    
    // Verify job exists and is completed
    const job = await Job.findById(job_id);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'JOB_NOT_FOUND',
          message: 'Job not found'
        }
      });
    }
    
    if (job.status !== 'completed') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'JOB_NOT_COMPLETED',
          message: 'Can only rate completed jobs'
        }
      });
    }
    
    // Verify rater is the client
    if (job.client.toString() !== raterId.toString()) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Only the client can rate this job'
        }
      });
    }
    
    // Check if already reviewed
    const existingReview = await Review.findOne({ job: job_id });
    
    if (existingReview) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ALREADY_REVIEWED',
          message: 'You have already reviewed this job'
        }
      });
    }
    
    // Create review
    const review = new Review({
      job: job_id,
      rater: raterId,
      ratee: job.assigned_worker,
      overall_rating,
      category_ratings,
      review_text,
      would_recommend: would_recommend ?? true,
      images: images || [],
      is_verified_purchase: true
    });
    
    await review.save();
    
    // Update worker's rating
    const workerProfile = await WorkerProfile.findOne({ user: job.assigned_worker });
    
    if (workerProfile) {
      await workerProfile.updateRating();
      
      // Update badges based on rating
      if (workerProfile.overall_rating >= 4.8 && workerProfile.total_reviews >= 20) {
        if (!workerProfile.badges.includes('top_rated')) {
          workerProfile.badges.push('top_rated');
        }
      }
      
      workerProfile.total_jobs_completed += 1;
      await workerProfile.save();
    }
    
    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: {
        review_id: review._id,
        overall_rating: review.overall_rating,
        created_at: review.createdAt
      }
    });
    
  } catch (error) {
    logger.error(`Submit rating error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'REVIEW_ERROR',
        message: 'Failed to submit review'
      }
    });
  }
};

/**
 * Get worker ratings summary with time-decay algorithm
 */
exports.getWorkerRatings = async (req, res) => {
  try {
    const { worker_id } = req.params;
    const { limit = 5 } = req.query;
    
    // Get worker profile
    const workerProfile = await WorkerProfile.findOne({ user: worker_id })
      .populate('user', 'full_name');
    
    if (!workerProfile) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'WORKER_NOT_FOUND',
          message: 'Worker profile not found'
        }
      });
    }
    
    // Get time-decayed rating stats using the static method
    const ratingStats = await Review.getTimeDecayedRating(worker_id);
    
    // Get recent reviews
    const recentReviews = await Review.find({ ratee: worker_id })
      .populate('rater', 'full_name')
      .populate('job', 'title')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));
    
    // Format reviews
    const formattedReviews = recentReviews.map(review => ({
      review_id: review._id,
      client_name: review.rater?.full_name || 'Anonymous',
      rating: review.overall_rating,
      review_text: review.review_text,
      job_title: review.job?.title || 'Unknown Job',
      created_at: review.createdAt,
      category_ratings: review.category_ratings
    }));
    
    // Determine badges
    const badges = workerProfile.badges || [];
    
    if (workerProfile.user.nin_verification_status === 'verified' && !badges.includes('verified_nin')) {
      badges.push('verified_nin');
    }
    
    if (workerProfile.response_rate >= 90 && !badges.includes('fast_responder')) {
      badges.push('fast_responder');
    }
    
    res.status(200).json({
      success: true,
      data: {
        worker_id: worker_id,
        overall_rating: ratingStats.overall_rating,
        total_reviews: ratingStats.total_reviews,
        rating_distribution: ratingStats.rating_distribution,
        category_averages: ratingStats.category_averages,
        recent_reviews: formattedReviews,
        badges: badges,
        response_rate: workerProfile.response_rate,
        average_response_time_minutes: workerProfile.average_response_time_minutes
      }
    });
    
  } catch (error) {
    logger.error(`Get worker ratings error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'FETCH_ERROR',
        message: 'Failed to fetch ratings'
      }
    });
  }
};

/**
 * Respond to a review (worker can reply)
 */
exports.respondToReview = async (req, res) => {
  try {
    const { review_id } = req.params;
    const { response_text } = req.body;
    
    const responderId = req.user.userId;
    
    const review = await Review.findById(review_id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'REVIEW_NOT_FOUND',
          message: 'Review not found'
        }
      });
    }
    
    // Only the ratee (worker) can respond
    if (review.ratee.toString() !== responderId.toString()) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Only the reviewed worker can respond'
        }
      });
    }
    
    review.response = {
      text: response_text,
      responded_at: new Date()
    };
    
    await review.save();
    
    res.status(200).json({
      success: true,
      message: 'Response added successfully',
      data: {
        response: review.response
      }
    });
    
  } catch (error) {
    logger.error(`Respond to review error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'RESPONSE_ERROR',
        message: 'Failed to add response'
      }
    });
  }
};

/**
 * Mark review as helpful
 */
exports.markHelpful = async (req, res) => {
  try {
    const { review_id } = req.params;
    
    const review = await Review.findById(review_id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'REVIEW_NOT_FOUND',
          message: 'Review not found'
        }
      });
    }
    
    review.helpful_count += 1;
    await review.save();
    
    res.status(200).json({
      success: true,
      data: {
        helpful_count: review.helpful_count
      }
    });
    
  } catch (error) {
    logger.error(`Mark helpful error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'HELPFUL_ERROR',
        message: 'Failed to mark review as helpful'
      }
    });
  }
};
