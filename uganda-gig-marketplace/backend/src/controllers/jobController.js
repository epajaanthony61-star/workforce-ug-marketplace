const Job = require('../models/Job');
const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const EscrowPayment = require('../models/EscrowPayment');
const geolib = require('geolib');
const logger = require('../utils/logger');

/**
 * Create a new job post
 */
exports.createJob = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      subcategories,
      job_type,
      budget,
      location,
      urgency,
      preferred_start_date,
      images,
      milestones
    } = req.body;
    
    const client = req.user.userId;
    
    // Validate client exists
    const clientUser = await User.findById(client);
    if (!clientUser) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'CLIENT_NOT_FOUND',
          message: 'Client not found'
        }
      });
    }
    
    // Calculate total milestone amount
    const totalMilestoneAmount = milestones 
      ? milestones.reduce((sum, m) => sum + m.amount, 0)
      : budget.amount;
    
    // Create job
    const job = new Job({
      client,
      title,
      description,
      category,
      subcategories: subcategories || [],
      job_type: job_type || 'one_time',
      budget: {
        amount: totalMilestoneAmount,
        currency: budget?.currency || 'UGX',
        negotiable: budget?.negotiable ?? true
      },
      location,
      urgency: urgency || 'medium',
      preferred_start_date,
      images: images || [],
      milestones: milestones || [],
      status: 'open'
    });
    
    await job.save();
    
    // Find matched workers
    const matchedWorkers = await findMatchedWorkers(job);
    
    // Initialize escrow (pending funding)
    const escrow = new EscrowPayment({
      job: job._id,
      client,
      worker: null, // Will be assigned when worker is selected
      total_amount: totalMilestoneAmount,
      currency: 'UGX',
      payment_provider: 'MTN_MOBILE_MONEY', // Default, can be updated
      payer_phone: clientUser.phone_number,
      recipient_phone: null,
      balance_remaining: totalMilestoneAmount,
      milestones: (milestones || []).map(m => ({
        milestone_id: m.milestone_id,
        amount: m.amount,
        description: m.description,
        status: 'pending'
      })),
      status: 'pending_approval'
    });
    
    await escrow.save();
    
    // Update job with escrow reference
    job.escrow = escrow._id;
    await job.save();
    
    res.status(201).json({
      success: true,
      message: 'Job posted successfully',
      data: {
        job_id: job._id,
        status: job.status,
        posted_at: job.createdAt,
        matched_workers_count: matchedWorkers.length,
        escrow_account: escrow._id,
        total_escrow_amount: totalMilestoneAmount
      }
    });
    
  } catch (error) {
    logger.error(`Create job error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'JOB_CREATE_ERROR',
        message: 'Failed to create job'
      }
    });
  }
};

/**
 * Find matched workers for a job using location and skills
 */
const findMatchedWorkers = async (job, options = {}) => {
  const { limit = 10, radius_km = job.location.radius_km, min_rating = 0 } = options;
  
  // Find workers within radius
  const workers = await WorkerProfile.find({
    availability: { $in: ['available', 'full_time', 'part_time'] },
    overall_rating: { $gte: min_rating },
    $or: [
      { categories: job.category },
      { skills: { $in: job.subcategories } }
    ]
  })
  .populate('user', 'location phone_verified')
  .limit(limit * 2); // Get more to filter by distance
  
  // Calculate match scores and filter by distance
  const matchedWorkers = [];
  
  for (const worker of workers) {
    if (!worker.user || !worker.user.location) continue;
    
    const distance = geolib.getDistance(
      { latitude: job.location.latitude, longitude: job.location.longitude },
      { latitude: worker.user.location.latitude, longitude: worker.user.location.longitude }
    ) / 1000; // Convert to km
    
    if (distance > radius_km) continue;
    
    // Calculate match score
    const matchScore = calculateMatchScore(worker, job, distance);
    
    if (matchScore.match_score >= 50) { // Minimum threshold
      matchedWorkers.push({
        worker,
        distance,
        matchScore
      });
    }
  }
  
  // Sort by match score
  matchedWorkers.sort((a, b) => b.matchScore.match_score - a.matchScore.match_score);
  
  return matchedWorkers.slice(0, limit);
};

/**
 * Calculate match score between worker and job
 */
const calculateMatchScore = (worker, job, distanceKm) => {
  // Distance scoring (0-40 points)
  let distanceScore;
  if (distanceKm <= 2) distanceScore = 40;
  else if (distanceKm <= 5) distanceScore = 35;
  else if (distanceKm <= 10) distanceScore = 25;
  else if (distanceKm <= 20) distanceScore = 15;
  else distanceScore = 5;
  
  // Skills match (0-30 points)
  const requiredSkills = new Set(job.subcategories);
  const workerSkills = new Set(worker.skills);
  const skillOverlap = [...requiredSkills].filter(s => workerSkills.has(s)).length;
  const skillScore = requiredSkills.size > 0 
    ? Math.min(30, (skillOverlap / requiredSkills.size) * 30)
    : 15;
  
  // Rating score (0-20 points)
  const ratingScore = (worker.overall_rating / 5.0) * 20;
  
  // Availability score (0-10 points)
  const availabilityScore = ['available', 'full_time'].includes(worker.availability) ? 10 : 5;
  
  // Total score
  const totalScore = distanceScore + skillScore + ratingScore + availabilityScore;
  
  return {
    match_score: Math.round(totalScore * 10) / 10,
    distance_km: Math.round(distanceKm * 10) / 10,
    skill_match_percentage: requiredSkills.size > 0 
      ? Math.round((skillOverlap / requiredSkills.size) * 100) 
      : 50
  };
};

/**
 * Get matched workers for a job
 */
exports.getMatchedWorkers = async (req, res) => {
  try {
    const { job_id } = req.params;
    const { limit = 10, radius_km = 10, min_rating = 3.0 } = req.query;
    
    const job = await Job.findById(job_id).populate('client');
    
    if (!job) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'JOB_NOT_FOUND',
          message: 'Job not found'
        }
      });
    }
    
    const matches = await findMatchedWorkers(job, {
      limit: parseInt(limit),
      radius_km: parseFloat(radius_km),
      min_rating: parseFloat(min_rating)
    });
    
    const formattedMatches = matches.map(match => ({
      worker_id: match.worker.user._id,
      full_name: match.worker.user.full_name,
      skills: match.worker.skills,
      distance_km: match.matchScore.distance_km,
      rating: match.worker.overall_rating,
      total_jobs_completed: match.worker.total_jobs_completed,
      hourly_rate: match.worker.hourly_rate,
      availability: match.worker.availability,
      verified: match.worker.verified || match.worker.user.nin_verification_status === 'verified',
      portfolio_preview: match.worker.portfolio_images.slice(0, 3).map(img => img.url),
      match_score: match.matchScore.match_score
    }));
    
    res.status(200).json({
      success: true,
      data: {
        job_id: job._id,
        matched_workers: formattedMatches,
        total_matches: matches.length
      }
    });
    
  } catch (error) {
    logger.error(`Get matched workers error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'MATCH_ERROR',
        message: 'Failed to get matched workers'
      }
    });
  }
};

/**
 * Worker applies to a job
 */
exports.applyToJob = async (req, res) => {
  try {
    const { job_id } = req.params;
    const {
      proposed_amount,
      estimated_duration_hours,
      availability_date,
      cover_letter,
      milestone_proposals
    } = req.body;
    
    const workerId = req.user.userId;
    
    // Verify worker exists
    const worker = await WorkerProfile.findOne({ user: workerId });
    if (!worker) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'WORKER_NOT_FOUND',
          message: 'Worker profile not found'
        }
      });
    }
    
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
    
    if (job.status !== 'open') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'JOB_NOT_OPEN',
          message: 'Job is no longer accepting applications'
        }
      });
    }
    
    // Check if already applied
    const existingApplication = job.applications.find(
      app => app.worker.toString() === workerId.toString()
    );
    
    if (existingApplication) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ALREADY_APPLIED',
          message: 'You have already applied to this job'
        }
      });
    }
    
    // Add application
    job.applications.push({
      worker: workerId,
      proposed_amount,
      estimated_duration_hours,
      availability_date,
      cover_letter,
      status: 'pending'
    });
    
    await job.save();
    
    const application = job.applications[job.applications.length - 1];
    
    res.status(200).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        application_id: application._id,
        status: application.status,
        submitted_at: application.applied_at
      }
    });
    
  } catch (error) {
    logger.error(`Apply to job error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'APPLICATION_ERROR',
        message: 'Failed to submit application'
      }
    });
  }
};

/**
 * Get all jobs with filters
 */
exports.getJobs = async (req, res) => {
  try {
    const { category, status, district, limit = 20, skip = 0 } = req.query;
    
    const filters = {};
    if (category) filters.category = category;
    if (status) filters.status = status;
    if (district) filters['location.district'] = district;
    
    const jobs = await Job.find(filters)
      .populate('client', 'full_name phone_number')
      .populate('assigned_worker', 'full_name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));
    
    const total = await Job.countDocuments(filters);
    
    res.status(200).json({
      success: true,
      data: {
        jobs,
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
    
  } catch (error) {
    logger.error(`Get jobs error: ${error.message}`);
    res.status(500).json({
      success: false,
      error: {
        code: 'FETCH_ERROR',
        message: 'Failed to fetch jobs'
      }
    });
  }
};
