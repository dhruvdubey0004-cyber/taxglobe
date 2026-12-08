const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true, index: true },
  docType: { type: String, enum: ['PAN', 'Aadhaar', 'GST', 'TRC', 'Form10F', 'BankProof', 'Other'], default: 'Other' },
  storedName: { type: String, required: true, unique: true },
  mimeType: { type: String, enum: ['image/jpeg', 'application/pdf'], required: true },
  sizeBytes: { type: Number, required: true, max: 5 * 1024 * 1024 },
  status: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Pending' },
  adminNote: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Document', documentSchema);
