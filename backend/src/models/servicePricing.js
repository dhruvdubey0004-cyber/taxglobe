const mongoose = require('mongoose');

const servicePricingSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true }, // SRV-01
  name: { type: String, required: true, trim: true },
  price: { type: String, required: true }, // e.g. "₹4,999"
  priceSuffix: { type: String, default: '' }, // e.g. "starting"
  description: { type: String, default: '' },
  features: { type: [String], default: [] },
  ctaText: { type: String, default: 'Get Started' },
  badge: { type: String, default: '' }, // e.g. "MOST POPULAR"
  badgeColor: { type: String, default: 'emerald' }, // emerald | purple
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  sortOrder: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ServicePricing', servicePricingSchema, 'service_pricing');
