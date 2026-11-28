const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['User', 'Founder', 'CA', 'Admin'], default: 'User' },
  emailVerified: { type: Boolean, default: false },
  mapped_corridors: { type: [String], default: [] },
  crossBorderDetails: {
    residenceCountry: { type: String, default: 'India' },
    clientCountries: { type: [String], default: ['USA'] },
    flowDirection: { type: String, default: 'I receive money from abroad' },
    serviceType: { type: String, default: 'Software / SaaS' },
    primaryCurrency: { type: String, default: 'USD' },
    annualVolume: { type: String, default: '$10k-$50k' }
  }
}, { timestamps: true });

module.exports = mongoose.model('user', userSchema);