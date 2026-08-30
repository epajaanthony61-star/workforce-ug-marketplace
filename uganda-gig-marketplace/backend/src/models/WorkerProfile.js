const mongoose = require('mongoose');

const workerProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  skills: [{
    type: String,
    required: true
  }],
  categories: [{
    type: String,
    enum: ['plumbing', 'electrical', 'mechanic', 'tailor', 'carpentry', 'painting', 'masonry', 'cleaning', 'other'],
    required: true
  }],
  hourly_rate: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'UGX',
    enum: ['UGX']
  },
  availability: {
    type: String,
    enum: ['full_time', 'part_time', 'available', 'busy'],
    default: 'available'
  },
  portfolio_images: [{
    url: {
      type: String,
      required: true
    },
    caption: String,
    uploaded_at: {
      type: Date,
      default: Date.now
    }
  }],
  mobile_money_number: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        return /^\+256\d{9}$/.test(v);
      }
    }
  },
  mobile_money_provider: {
    type: String,
    enum: ['MTN', 'AIRTEL', 'AFRICELL'],
    required: true
  },
  overall_rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  total_reviews: {
    type: Number,
    default: 0
  },
  total_jobs_completed: {
    type: Number,
    default: 0
  },
  total_jobs_cancelled: {
    type: Number,
    default: 0
  },
  badges: [{
    type: String,
    enum: ['verified_nin', 'top_rated', 'fast_responder', 'reliable', 'rising_talent']
  }],
  verified: {
    type: Boolean,
    default: false
  },
  response_rate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  average_response_time_minutes: {
    type: Number,
    default: 0
  },
  bio: {
    type: String,
    maxlength: 500
  },
  years_of_experience: {
    type: Number,
    min: 0
  }
}, {
  timestamps: true
});

// Index for location-based queries (through user reference)
workerProfileSchema.index({ categories: 1, availability: 1 });
workerProfileSchema.index({ overall_rating: -1 });
workerProfileSchema.index({ skills: 1 });

// Update overall rating when reviews change
workerProfileSchema.methods.updateRating = async function() {
  const Review = mongoose.model('Review');
  const stats = await Review.aggregate([
    { $match: { ratee: this.user } },
    {
      $group: {
        _id: null,
        average: { $avg: '$overall_rating' },
        count: { $sum: 1 }
      }
    }
  ]);
  
  if (stats.length > 0) {
    this.overall_rating = Math.round(stats[0].average * 10) / 10;
    this.total_reviews = stats[0].count;
  } else {
    this.overall_rating = 0;
    this.total_reviews = 0;
  }
  
  await this.save();
};

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);
