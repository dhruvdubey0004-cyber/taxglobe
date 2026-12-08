const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  otpHash: { type: String, required: true },
  purpose: { type: String, enum: ['register', '2fa', 'onboarding', 'general'], default: 'general' },
  attempts: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  used: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: 300 }
});

module.exports = mongoose.model('OTP', otpSchema);
