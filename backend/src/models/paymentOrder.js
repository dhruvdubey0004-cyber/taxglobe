const mongoose = require('mongoose');

const paymentOrderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true, index: true },
  serviceCode: { type: String, required: true, trim: true },
  serviceName: { type: String, required: true },
  quantity: { type: Number, default: 1, min: 1 },
  unitPriceInr: { type: Number, required: true, min: 1 },
  couponCode: { type: String, default: '' },
  discountAmountInr: { type: Number, default: 0, min: 0 },
  finalAmountInr: { type: Number, required: true, min: 1 },
  orderId: { type: String, required: true, unique: true },
  paymentId: { type: String, default: '' },
  status: { type: String, enum: ['Created', 'Paid', 'Failed', 'ComingSoon'], default: 'ComingSoon' },
  signatureVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PaymentOrder', paymentOrderSchema);
