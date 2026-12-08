const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();

const auth = require('../middleware/auth');
const { requireAuth } = auth;
const { validateBody, parsePriceInr, z } = require('../middleware/security');
const { seedDefaultServices, seedDefaultCorridors, seedDefaultCoupons } = require('../utils/seedDefaults');
const ServicePricing = require('../models/servicePricing');
const Corridor = require('../models/corridor');
const CalculatorRules = require('../models/calculatorRules');
const { Coupon, CouponUsage } = require('../models/coupon');
const PaymentOrder = require('../models/paymentOrder');
const Document = require('../models/document');

// ── PUBLIC SAFE CATALOG ENDPOINTS (Active non-PII items only) ─────
router.get('/public/services', async (req, res) => {
  try {
    await seedDefaultServices();
    const services = await ServicePricing.find({ status: 'Active' }).sort({ sortOrder: 1 });
    res.json({ success: true, data: services });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/public/corridors', async (req, res) => {
  try {
    await seedDefaultCorridors();
    const corridors = await Corridor.find({ status: 'Active' }).sort({ fromCountry: 1, toCountry: 1 });
    res.json({ success: true, data: corridors });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/public/calculator-rules', async (req, res) => {
  try {
    let rules = await CalculatorRules.findOne().sort({ updatedAt: -1 });
    if (!rules) rules = await CalculatorRules.create({});
    res.json({ success: true, data: rules });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── #17 PRIVACY & DATA RETENTION POLICY ENDPOINT ─────────────────
router.get('/privacy-policy', (req, res) => {
  res.json({
    success: true,
    policy: {
      encryptionStandard: 'AES-256-GCM at rest for PAN, Aadhaar, and bank details; bcrypt for passwords & OTPs; TLS/HTTPS in transit.',
      retentionAndDeletion: {
        otpCodes: 'Automatically deleted after 5 minutes (MongoDB TTL).',
        passwordResetTokens: 'Automatically deleted after 15 minutes or immediately on single use.',
        idleSessionTimeout: 'Auto logout after 20 minutes of inactivity.',
        accountAndKycData: 'Retained while account is active; deleted immediately on self-service erasure or within 30 days of written request.',
      },
      backups: 'Encrypted daily snapshots stored off-site for 30 days before automatic pruning.',
    },
  });
});

// ── COUPONS (1 coupon per user 1 time only, backend usage table) ──
const couponSchema = z.object({
  couponCode: z.string().min(2).max(30),
  serviceCode: z.string().min(2).max(20),
  quantity: z.coerce.number().int().positive().max(100).optional().default(1),
});

router.post('/coupons/apply', requireAuth, validateBody(couponSchema), async (req, res) => {
  try {
    await seedDefaultServices();
    await seedDefaultCoupons();

    const code = req.body.couponCode.toUpperCase().trim();
    const { serviceCode, quantity } = req.body;

    const serviceDoc = await ServicePricing.findOne({ code: serviceCode, status: 'Active' });
    if (!serviceDoc) {
      return res.status(400).json({ success: false, message: 'Invalid service package.' });
    }

    const coupon = await Coupon.findOne({ code, active: true });
    if (!coupon || (coupon.expiresAt && coupon.expiresAt < new Date())) {
      return res.status(400).json({ success: false, message: 'Invalid or expired coupon code.' });
    }

    const alreadyUsed = await CouponUsage.findOne({ couponCode: code, userId: req.user.id });
    if (alreadyUsed) {
      return res.status(409).json({ success: false, message: 'You have already redeemed this coupon once.' });
    }

    const unitPrice = parsePriceInr(serviceDoc.price);
    const baseTotal = unitPrice * quantity;
    const rawDiscount = Math.floor((baseTotal * coupon.discountPercent) / 100);
    const discountAmount = Math.min(rawDiscount, coupon.maxDiscountInr || rawDiscount);
    const finalAmount = Math.max(1, baseTotal - discountAmount);

    res.json({
      success: true,
      couponCode: code,
      discountPercent: coupon.discountPercent,
      discountAmountInr: discountAmount,
      originalAmountInr: baseTotal,
      finalAmountInr: finalAmount,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── PAYMENT ORDERS & SIGNATURE VERIFICATION ───────────────────────
const createOrderSchema = z.object({
  serviceCode: z.string().min(2).max(20),
  quantity: z.coerce.number().int().positive('Quantity must be > 0').max(100).default(1),
  couponCode: z.string().max(30).optional().default(''),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().min(6).max(100),
  paymentId: z.string().min(4).max(100),
  signature: z.string().min(16).max(256),
});

router.post('/payments/create-order', requireAuth, validateBody(createOrderSchema), async (req, res) => {
  try {
    await seedDefaultServices();
    await seedDefaultCoupons();

    const { serviceCode, quantity, couponCode } = req.body;
    const serviceDoc = await ServicePricing.findOne({ code: serviceCode, status: 'Active' });
    if (!serviceDoc) {
      return res.status(400).json({ success: false, message: 'Invalid or inactive service package.' });
    }

    const unitPriceInr = parsePriceInr(serviceDoc.price);
    if (unitPriceInr <= 0) {
      return res.status(400).json({ success: false, message: 'Service pricing unavailable.' });
    }

    let discountAmountInr = 0;
    let appliedCoupon = '';
    const cleanCode = couponCode ? couponCode.toUpperCase().trim() : '';

    if (cleanCode) {
      const coupon = await Coupon.findOne({ code: cleanCode, active: true });
      if (!coupon || (coupon.expiresAt && coupon.expiresAt < new Date())) {
        return res.status(400).json({ success: false, message: 'Invalid or expired coupon.' });
      }
      try {
        await CouponUsage.create({ couponCode: cleanCode, userId: req.user.id });
      } catch {
        return res.status(409).json({ success: false, message: 'Coupon already used by this account.' });
      }
      const subtotal = unitPriceInr * quantity;
      discountAmountInr = Math.min(
        Math.floor((subtotal * coupon.discountPercent) / 100),
        coupon.maxDiscountInr || subtotal
      );
      appliedCoupon = cleanCode;
    }

    const finalAmountInr = Math.max(1, unitPriceInr * quantity - discountAmountInr);
    const orderId = `ORD_${crypto.randomBytes(12).toString('hex')}`;

    const order = await PaymentOrder.create({
      userId: req.user.id,
      serviceCode: serviceDoc.code,
      serviceName: serviceDoc.name,
      quantity,
      unitPriceInr,
      couponCode: appliedCoupon,
      discountAmountInr,
      finalAmountInr,
      orderId,
      status: 'ComingSoon',
      signatureVerified: false,
    });

    res.status(201).json({
      success: true,
      paymentIntegrationStatus: 'COMING_SOON',
      message: 'Payment Coming Soon - Our team will contact you for payment.',
      data: {
        orderId: order.orderId,
        serviceCode: order.serviceCode,
        serviceName: order.serviceName,
        quantity: order.quantity,
        unitPriceInr: order.unitPriceInr,
        discountAmountInr: order.discountAmountInr,
        finalAmountInr: order.finalAmountInr,
        status: order.status,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.post('/payments/verify', requireAuth, validateBody(verifyPaymentSchema), async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;
    const order = await PaymentOrder.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (String(order.userId) !== String(req.user.id) && req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Forbidden: order belongs to another user.' });
    }

    const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
    if (!webhookSecret) {
      return res.status(503).json({
        success: false,
        message: 'Online payment verification is currently unavailable.',
      });
    }

    const expectedSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(`${order.orderId}|${paymentId}`)
      .digest('hex');

    const incomingBuf = Buffer.from(String(signature), 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');

    if (incomingBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(incomingBuf, expectedBuf)) {
      await PaymentOrder.updateOne({ _id: order._id }, { $set: { status: 'Failed', signatureVerified: false } });
      return res.status(400).json({ success: false, message: 'Invalid payment signature. Verification failed.' });
    }

    order.paymentId = paymentId;
    order.status = 'Paid';
    order.signatureVerified = true;
    await order.save();

    res.json({ success: true, message: 'Payment verified successfully.', data: order });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── #11 FILE UPLOAD SECURITY (Strictly PDF & JPG ONLY | max 5MB | Block exe/php/double extensions | Magic bytes | UUID filename) ──
const ALLOWED_EXT = new Set(['.pdf', '.jpg', '.jpeg']);
const ALLOWED_MIME = new Set(['application/pdf', 'image/jpeg']);
const DANGEROUS_EXT_PATTERN = /\.(exe|php|phtml|php3|php4|php5|js|jsx|ts|sh|bash|bat|cmd|msi|dll|so|py|rb|pl|cgi|asp|aspx|jsp|svg|html|htm)(\.|$)/i;

function detectMagicBytes(buffer, mime) {
  if (!buffer || buffer.length < 4) return false;
  if (mime === 'application/pdf') {
    return buffer.slice(0, 4).toString('ascii') === '%PDF';
  }
  if (mime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const baseName = path.basename(file.originalname || '');
    const ext = path.extname(baseName).toLowerCase();
    if (DANGEROUS_EXT_PATTERN.test(baseName)) {
      return cb(new Error('Blocked: executable or script file types (.exe, .php, .js, etc.) are strictly forbidden.'));
    }
    if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('Only PDF and JPG/JPEG files (max 5MB) are allowed.'));
    }
    cb(null, true);
  },
});

router.post('/documents/upload', requireAuth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Invalid file upload' });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File is required (PDF or JPG only, max 5MB).' });
    }

    const baseName = path.basename(req.file.originalname || '');
    const ext = path.extname(baseName).toLowerCase();
    if (DANGEROUS_EXT_PATTERN.test(baseName) || !ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(req.file.mimetype)) {
      return res.status(400).json({ success: false, message: 'Only PDF and JPG/JPEG files are permitted.' });
    }

    if (!detectMagicBytes(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({ success: false, message: 'File signature mismatch. Upload rejected.' });
    }

    const safeDocType = ['PAN', 'Aadhaar', 'GST', 'TRC', 'Form10F', 'BankProof', 'Other'].includes(req.body?.docType)
      ? req.body.docType
      : 'Other';

    const randomFilename = `${crypto.randomUUID()}${ext}`;
    const uploadRoot = process.env.VERCEL
      ? '/tmp/taxglobe_uploads'
      : path.join(__dirname, '..', '..', 'uploads');
    fs.mkdirSync(uploadRoot, { recursive: true });
    fs.writeFileSync(path.join(uploadRoot, randomFilename), req.file.buffer, { mode: 0o600 });

    const docRecord = await Document.create({
      userId: req.user.id,
      docType: safeDocType,
      storedName: randomFilename,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      status: 'Pending',
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded securely and queued for Admin verification.',
      data: {
        _id: docRecord._id,
        docType: docRecord.docType,
        status: docRecord.status,
        sizeBytes: docRecord.sizeBytes,
        createdAt: docRecord.createdAt,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/documents/my', requireAuth, async (req, res) => {
  try {
    const docs = await Document.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: docs });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/documents/:id', requireAuth, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    if (req.user.role !== 'Admin' && String(doc.userId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: cannot access another user document' });
    }
    res.json({ success: true, data: doc });
  } catch {
    res.status(400).json({ success: false, message: 'Invalid document ID' });
  }
});

module.exports = router;
