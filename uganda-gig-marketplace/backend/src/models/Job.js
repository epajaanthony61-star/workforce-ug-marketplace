const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  category: {
    type: String,
    required: true,
    enum: ['plumbing', 'electrical', 'mechanic', 'tailor', 'carpentry', 'painting', 'masonry', 'cleaning', 'other']
  },
  subcategories: [{
    type: String
  }],
  job_type: {
    type: String,
    enum: ['one_time', 'recurring', 'contract'],
    default: 'one_time'
  },
  budget: {
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'UGX',
      enum: ['UGX']
    },
    negotiable: {
      type: Boolean,
      default: true
    }
  },
  location: {
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    },
    address: {
      type: String,
      required: true
    },
    district: {
      type: String,
      required: true
    },
    radius_km: {
      type: Number,
      default: 10,
      min: 1,
      max: 100
    }
  },
  urgency: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  preferred_start_date: Date,
  images: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['open', 'in_progress', 'completed', 'cancelled', 'disputed'],
    default: 'open'
  },
  milestones: [{
    milestone_id: {
      type: String,
      unique: true
    },
    title: {
      type: String,
      required: true
    },
    description: String,
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'approved', 'disputed'],
      default: 'pending'
    },
    due_date: Date,
    completed_at: Date,
    approved_at: Date
  }],
  escrow: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EscrowPayment'
  },
  assigned_worker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  applications: [{
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    proposed_amount: Number,
    estimated_duration_hours: Number,
    availability_date: Date,
    cover_letter: String,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    },
    applied_at: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Index for geospatial queries
jobSchema.index({ location: '2dsphere' });
jobSchema.index({ category: 1, status: 1 });
jobSchema.index({ createdAt: -1 });

// Generate milestone ID
jobSchema.pre('validate', function(next) {
  if (this.milestones && this.milestones.length > 0) {
    this.milestones.forEach(milestone => {
      if (!milestone.milestone_id) {
        milestone.milestone_id = `msl_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }
    });
  }
  next();
});

module.exports = mongoose.model('Job', jobSchema);
