const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  rating: { type: Number, required: true, min: 1, max: 5 },
  category: { type: String, enum: ['Bug', 'Feature', 'UI', 'Other'], default: 'Other' },
  comment: { type: String, required: true, trim: true, maxlength: 2000 },
  name: { type: String, trim: true, maxlength: 120, default: '' },
  pageUrl: { type: String, trim: true, maxlength: 500, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Feedback', feedbackSchema);
