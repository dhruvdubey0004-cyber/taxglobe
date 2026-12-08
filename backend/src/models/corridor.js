const mongoose = require('mongoose');

const corridorSchema = new mongoose.Schema({
  fromCountry: { type: String, required: true, trim: true },
  toCountry: { type: String, required: true, trim: true },
  fromCode: { type: String, default: '' },
  toCode: { type: String, default: '' },
  whtRate: { type: String, default: '' },
  dtaaRate: { type: String, default: '' },
  highlight: { type: String, default: '' },
  tags: { type: [String], default: [] },
  treaties: { type: Number, default: 4 },
  avgSavings: { type: String, default: '' },
  notes: { type: String, default: '' },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Corridor', corridorSchema, 'corridors');
