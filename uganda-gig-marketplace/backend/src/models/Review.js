const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  rater: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ratee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  overall_rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  category_ratings: {
    quality_of_work: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    punctuality: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    professionalism: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    value_for_money: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    communication: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    }
  },
  review_text: {
    type: String,
    maxlength: 1000
  },
  would_recommend: {
    type: Boolean,
    default: true
  },
  images: [{
    type: String
  }],
  is_verified_purchase: {
    type: Boolean,
    default: true
  },
  helpful_count: {
    type: Number,
    default: 0
  },
  response: {
    text: String,
    responded_at: Date
  }
}, {
  timestamps: true
});

// Indexes
reviewSchema.index({ ratee: 1, createdAt: -1 });
reviewSchema.index({ job: 1 }, { unique: true }); // One review per job
reviewSchema.index({ rater: 1 });

// Prevent duplicate reviews for the same job
reviewSchema.index({ job: 1, rater: 1 }, { unique: true });

// Calculate weighted overall rating
reviewSchema.methods.calculateWeightedRating = function() {
  const weights = {
    quality_of_work: 0.35,
    punctuality: 0.20,
    professionalism: 0.20,
    value_for_money: 0.15,
    communication: 0.10
  };
  
  const ratings = this.category_ratings;
  const weightedSum = 
    (ratings.quality_of_work * weights.quality_of_work) +
    (ratings.punctuality * weights.punctuality) +
    (ratings.professionalism * weights.professionalism) +
    (ratings.value_for_money * weights.value_for_money) +
    (ratings.communication * weights.communication);
  
  return Math.round(weightedSum * 10) / 10;
};

// Pre-save hook to calculate overall rating
reviewSchema.pre('save', function(next) {
  if (this.isModified('category_ratings') || this.isNew) {
    this.overall_rating = this.calculateWeightedRating();
  }
  next();
});

// Static method to get time-decayed rating for a worker
reviewSchema.statics.getTimeDecayedRating = async function(workerId) {
  const reviews = await this.find({ ratee: workerId }).lean();
  
  if (reviews.length === 0) {
    return {
      overall_rating: 0,
      total_reviews: 0,
      rating_distribution: {
        5_star: 0,
        4_star: 0,
        3_star: 0,
        2_star: 0,
        1_star: 0
      },
      category_averages: {
        quality_of_work: 0,
        punctuality: 0,
        professionalism: 0,
        value_for_money: 0,
        communication: 0
      }
    };
  }
  
  const now = new Date();
  let weightedSum = 0;
  let weightTotal = 0;
  const distribution = {
    5_star: 0,
    4_star: 0,
    3_star: 0,
    2_star: 0,
    1_star: 0
  };
  const categorySums = {
    quality_of_work: 0,
    punctuality: 0,
    professionalism: 0,
    value_for_money: 0,
    communication: 0
  };
  
  reviews.forEach(review => {
    const ageInDays = (now - new Date(review.createdAt)) / (1000 * 60 * 60 * 24);
    const weight = Math.exp(-ageInDays / 365);
    
    weightedSum += review.overall_rating * weight;
    weightTotal += weight;
    
    // Distribution
    const stars = Math.round(review.overall_rating);
    distribution[`${stars}_star`]++;
    
    // Category averages
    Object.keys(categorySums).forEach(cat => {
      categorySums[cat] += review.category_ratings[cat];
    });
  });
  
  const finalRating = weightTotal > 0 ? weightedSum / weightTotal : 0;
  const categoryAverages = {};
  Object.keys(categorySums).forEach(cat => {
    categoryAverages[cat] = Math.round((categorySums[cat] / reviews.length) * 10) / 10;
  });
  
  return {
    overall_rating: Math.round(finalRating * 10) / 10,
    total_reviews: reviews.length,
    rating_distribution: distribution,
    category_averages: categoryAverages
  };
};

module.exports = mongoose.model('Review', reviewSchema);
