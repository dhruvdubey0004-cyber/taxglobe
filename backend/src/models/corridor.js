const mongoose = require('mongoose');

const corridorSchema = new mongoose.Schema({
  fromCountry: { type: String, required: true, trim: true },
  toCountry: { type: String, required: true, trim: true },
  whtRate: { type: String, default: '' }, // e.g. "15%"
  dtaaRate: { type: String, default: '' }, // e.g. "10%"
  notes: { type: String, default: '' },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Corridor', corridorSchema, 'corridors');
