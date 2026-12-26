const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['User', 'Founder', 'CA', 'Admin'], default: 'User' },
  emailVerified: { type: Boolean, default: false },
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  mapped_corridors: { type: [String], default: [] },
  crossBorderDetails: {
    residenceCountry: { type: String, default: 'India' },
    clientCountries: { type: [String], default: ['USA'] },
    flowDirection: { type: String, default: 'I receive money from abroad' },
    serviceType: { type: String, default: 'Software / SaaS' },
    primaryCurrency: { type: String, default: 'INR' },
    annualVolume: { type: String, default: '₹10L - ₹50 Lakhs' }
  }
}, { timestamps: true });

module.exports = mongoose.model('user', userSchema);
