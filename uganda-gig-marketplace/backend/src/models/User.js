const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  phone_number: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    validate: {
      validator: function(v) {
        return /^\+256\d{9}$/.test(v);
      },
      message: 'Phone number must be in format +256XXXXXXXXX'
    }
  },
  full_name: {
    type: String,
    required: true,
    trim: true
  },
  user_type: {
    type: String,
    enum: ['worker', 'client'],
    required: true
  },
  national_id_number: {
    type: String,
    sparse: true,
    unique: true
  },
  nin_verification_status: {
    type: String,
    enum: ['pending', 'processing', 'verified', 'rejected'],
    default: 'pending'
  },
  date_of_birth: {
    type: Date,
    sparse: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    sparse: true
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
    address: String,
    district: {
      type: String,
      required: true
    }
  },
  phone_verified: {
    type: Boolean,
    default: false
  },
  otp_code: String,
  otp_expires_at: Date,
  last_active: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for geospatial queries
userSchema.index({ location: '2dsphere' });
userSchema.index({ phone_number: 1 });

// Hash password before saving (if using password auth in future)
userSchema.pre('save', async function(next) {
  if (!this.isModified('phone_number')) return next();
  this.phone_number = this.phone_number.replace(/\D/g, '');
  if (!this.phone_number.startsWith('256')) {
    this.phone_number = '256' + this.phone_number;
  }
  this.phone_number = '+' + this.phone_number;
  next();
});

module.exports = mongoose.model('User', userSchema);
