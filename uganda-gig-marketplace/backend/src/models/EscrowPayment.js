const mongoose = require('mongoose');

const escrowPaymentSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  worker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  total_amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'UGX',
    enum: ['UGX']
  },
  payment_provider: {
    type: String,
    enum: ['MTN_MOBILE_MONEY', 'AIRTEL_MONEY'],
    required: true
  },
  payer_phone: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        return /^\+256\d{9}$/.test(v);
      }
    }
  },
  recipient_phone: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        return /^\+256\d{9}$/.test(v);
      }
    }
  },
  status: {
    type: String,
    enum: ['pending_approval', 'funded', 'partially_released', 'completed', 'disputed', 'refunded', 'failed'],
    default: 'pending_approval'
  },
  transaction_reference: {
    type: String,
    unique: true
  },
  milestones: [{
    milestone_id: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    description: String,
    status: {
      type: String,
      enum: ['pending', 'released', 'disputed', 'refunded'],
      default: 'pending'
    },
    released_at: Date,
    transaction_id: String
  }],
  balance_remaining: {
    type: Number,
    required: true
  },
  dispute: {
    dispute_id: String,
    reason: String,
    description: String,
    evidence_images: [String],
    requested_resolution: {
      type: String,
      enum: ['full_refund', 'partial_refund', 'full_release']
    },
    status: {
      type: String,
      enum: ['under_review', 'resolved'],
      default: 'under_review'
    },
    created_at: Date,
    resolved_at: Date,
    resolution_notes: String
  },
  funded_at: Date,
  completed_at: Date
}, {
  timestamps: true
});

// Indexes
escrowPaymentSchema.index({ job: 1 }, { unique: true });
escrowPaymentSchema.index({ client: 1, createdAt: -1 });
escrowPaymentSchema.index({ worker: 1, createdAt: -1 });
escrowPaymentSchema.index({ status: 1 });

// Calculate balance remaining
escrowPaymentSchema.methods.calculateBalance = function() {
  const released = this.milestones
    .filter(m => m.status === 'released')
    .reduce((sum, m) => sum + m.amount, 0);
  
  this.balance_remaining = this.total_amount - released;
  
  if (this.balance_remaining === 0 && this.status !== 'disputed') {
    this.status = 'completed';
    this.completed_at = new Date();
  } else if (this.balance_remaining > 0 && this.balance_remaining < this.total_amount) {
    this.status = 'partially_released';
  }
  
  return this.balance_remaining;
};

// Release a milestone payment
escrowPaymentSchema.methods.releaseMilestone = function(milestoneId, transactionId) {
  const milestone = this.milestones.id(milestoneId);
  
  if (!milestone) {
    throw new Error('Milestone not found');
  }
  
  if (milestone.status !== 'pending') {
    throw new Error('Milestone already processed');
  }
  
  milestone.status = 'released';
  milestone.released_at = new Date();
  milestone.transaction_id = transactionId;
  
  const balance = this.calculateBalance();
  
  return {
    milestone,
    balance_remaining: balance
  };
};

module.exports = mongoose.model('EscrowPayment', escrowPaymentSchema);
