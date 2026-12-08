const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountPercent: { type: Number, required: true, min: 1, max: 100 },
  maxDiscountInr: { type: Number, default: 5000, min: 0 },
  active: { type: Boolean, default: true },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
});

const couponUsageSchema = new mongoose.Schema({
  couponCode: { type: String, required: true, uppercase: true, trim: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true },
  orderId: { type: String, default: '' },
  usedAt: { type: Date, default: Date.now },
});

couponUsageSchema.index({ couponCode: 1, userId: 1 }, { unique: true });

const Coupon = mongoose.model('Coupon', couponSchema);
const CouponUsage = mongoose.model('CouponUsage', couponUsageSchema);

module.exports = { Coupon, CouponUsage };
