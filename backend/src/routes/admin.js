// backend/src/routes/admin.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const { requireAuth, requireAdmin, requireAdminIP } = auth;
const { validateBody, strongPasswordSchema, z } = require('../middleware/security');
const { seedDefaultServices, seedDefaultCorridors } = require('../utils/seedDefaults');
const { decryptSensitive, maskAadhar, maskBankAccount } = require('../utils/cryptoVault');
const { runBackup, listBackups } = require('../scripts/backupDatabase');
const { REAL_TREATIES } = require('../data/worldTaxData');
const User = require('../models/user');
const Onboarding = require('../models/onboarding');
const OTP = require('../models/otp');
const Treaty = require('../models/treaty');
const Simulation = require('../models/simulation');
const ServicePricing = require('../models/servicePricing');
const Corridor = require('../models/corridor');
const CalculatorRules = require('../models/calculatorRules');
const Document = require('../models/document');
const Feedback = require('../models/feedback');

// Lock EVERY /api/admin/* route strictly behind JWT + DB-verified Admin role + IP Allowlist check
router.use(requireAuth, requireAdmin, requireAdminIP);

const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(150),
  password: strongPasswordSchema,
  role: z.enum(['User', 'Founder', 'CA', 'Admin']).optional().default('User'),
});

const rolePatchSchema = z.object({
  role: z.enum(['User', 'Founder', 'CA', 'Admin']),
});

const onboardingPatchSchema = z.object({
  status: z.string().max(40).optional(),
  verificationStatus: z.enum(['Pending', 'Verified', 'Rejected']).optional(),
  emailVerified: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});

const serviceCreateSchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(2).max(100),
  price: z.string().min(1).max(40),
  priceSuffix: z.string().max(40).optional().default(''),
  description: z.string().max(500).optional().default(''),
  features: z.array(z.string().max(120)).optional().default([]),
  ctaText: z.string().max(50).optional().default('Get Started'),
  badge: z.string().max(30).optional().default(''),
  badgeColor: z.enum(['emerald', 'purple']).optional().default('emerald'),
  status: z.enum(['Active', 'Inactive']).optional().default('Active'),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional().default(0),
});

const corridorSchema = z.object({
  fromCountry: z.string().min(2).max(60),
  toCountry: z.string().min(2).max(60),
  fromCode: z.string().max(10).optional().default(''),
  toCode: z.string().max(10).optional().default(''),
  whtRate: z.string().max(20).optional().default(''),
  dtaaRate: z.string().max(20).optional().default(''),
  highlight: z.string().max(300).optional().default(''),
  notes: z.string().max(300).optional().default(''),
  status: z.enum(['Active', 'Inactive']).optional().default('Active'),
});

const calcRulesSchema = z.object({
  defaultWhtRate: z.coerce.number().min(0).max(100),
  dtaaRate: z.coerce.number().min(0).max(100),
  gstRate: z.coerce.number().min(0).max(100),
  notes: z.string().max(500).optional().default(''),
});

// ── OVERALL STATS ────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [
      userCount, onboardingCount, verifiedOnboardingCount,
      pendingOnboardingCount, otpCount, treatyCount, simulationCount, docPendingCount
    ] = await Promise.all([
      User.countDocuments(),
      Onboarding.countDocuments(),
      Onboarding.countDocuments({ $or: [{ verificationStatus: 'Verified' }, { emailVerified: true }] }),
      Onboarding.countDocuments({ verificationStatus: 'Pending' }),
      OTP.countDocuments(),
      Treaty.countDocuments(),
      Simulation.countDocuments(),
      Document.countDocuments({ status: 'Pending' }),
    ]);

    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    const leadsByBusinessType = await Onboarding.aggregate([
      { $group: { _id: '$businessType', count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: {
        counts: {
          users: userCount,
          onboarding: onboardingCount,
          verifiedOnboarding: verifiedOnboardingCount,
          pendingOnboarding: pendingOnboardingCount,
          otps: otpCount,
          treaties: treatyCount,
          simulations: simulationCount,
          pendingDocuments: docPendingCount,
        },
        usersByRole,
        leadsByBusinessType
      }
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── USERS ────────────────────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.post('/users', validateBody(createUserSchema), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const cleanEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const newUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role,
    });

    const userObj = newUser.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: userObj,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.patch('/users/:id/role', validateBody(rolePatchSchema), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role: req.body.role } },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to update user role.' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'User removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to delete user.' });
  }
});

// ── ONBOARDING PROFILES (Decrypt PAN cleanly, mask Aadhaar/Bank for display) ──
router.get('/onboarding', async (req, res) => {
  try {
    const profiles = await Onboarding.find().sort({ createdAt: -1 }).lean();
    const formatted = profiles.map(doc => ({
      ...doc,
      panNumber: decryptSensitive(doc.panNumber),
      aadharNumber: maskAadhar(doc.aadharNumber),
      bankAccount: maskBankAccount(doc.bankAccount),
    }));
    res.json({ success: true, data: formatted });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.patch('/onboarding/:id', validateBody(onboardingPatchSchema), async (req, res) => {
  try {
    const { status, verificationStatus, emailVerified, notes } = req.body;
    const updateFields = {};
    if (status !== undefined) updateFields.status = status;
    if (verificationStatus !== undefined) updateFields.verificationStatus = verificationStatus;
    if (emailVerified !== undefined) updateFields.emailVerified = emailVerified;
    if (notes !== undefined) updateFields.notes = notes;

    const updated = await Onboarding.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    ).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Entry not found' });
    res.json({
      success: true,
      data: {
        ...updated,
        panNumber: decryptSensitive(updated.panNumber),
        aadharNumber: maskAadhar(updated.aadharNumber),
        bankAccount: maskBankAccount(updated.bankAccount),
      },
    });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to update lead.' });
  }
});

router.delete('/onboarding/:id', async (req, res) => {
  try {
    await Onboarding.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Onboarding entry removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to delete entry.' });
  }
});

// ── DOCUMENTS (Admin Approve / Reject) ────────────────────────────
router.get('/documents', async (req, res) => {
  try {
    const docs = await Document.find().populate('userId', 'name email role').sort({ createdAt: -1 });
    res.json({ success: true, data: docs });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.patch('/documents/:id', validateBody(z.object({
  status: z.enum(['Pending', 'Verified', 'Rejected']),
  adminNote: z.string().max(400).optional(),
})), async (req, res) => {
  try {
    const updated = await Document.findByIdAndUpdate(
      req.params.id,
      { $set: { status: req.body.status, ...(req.body.adminNote !== undefined ? { adminNote: req.body.adminNote } : {}) } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Document not found' });
    res.json({ success: true, data: updated });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to update document status.' });
  }
});

// ── OTP AUDIT LOGS (never expose OTP hash or code) ────────────────
router.get('/otps', async (req, res) => {
  try {
    const otps = await OTP.find()
      .select('email purpose attempts verified used createdAt')
      .sort({ createdAt: -1 });
    const safeOtps = otps.map(o => ({
      _id: o._id,
      email: o.email,
      purpose: o.purpose || 'general',
      otp: o.verified ? 'VERIFIED' : 'PROTECTED',
      attempts: o.attempts,
      verified: o.verified,
      used: o.used,
      createdAt: o.createdAt,
    }));
    res.json({ success: true, data: safeOtps });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.delete('/otps/:id', async (req, res) => {
  try {
    await OTP.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'OTP entry removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to remove OTP entry.' });
  }
});

// ── DATA: TREATIES & SIMULATIONS ─────────────────────────────────
router.get('/treaties', async (req, res) => {
  try {
    const existing = await Treaty.find().lean();
    const isLegacyDemo = existing.length === 0 || (existing.length <= 22 && existing.every(t => /^IN-(US|SG|UAE|UK) DTAA$/.test(t.source_reference || '')));
    if (isLegacyDemo) {
      await Treaty.deleteMany({});
      await Treaty.insertMany(REAL_TREATIES);
    }
    const treaties = await Treaty.find().sort({ from_country: 1, to_country: 1, income_type: 1 });
    const formatted = treaties.map(t => {
      const doc = t.toObject ? t.toObject() : t;
      return {
        _id: doc._id,
        from_country: doc.from_country,
        to_country: doc.to_country,
        from: doc.from_country,
        to: doc.to_country,
        income_type: doc.income_type,
        incomeType: doc.income_type,
        article_no: doc.article_no,
        article: doc.article_no,
        wht_rate: doc.wht_rate,
        treatyRate: doc.wht_rate,
        domestic_rate: doc.domestic_rate,
        domesticRate: doc.domestic_rate,
        source_reference: doc.source_reference,
        status: doc.status || 'Active',
        createdAt: doc.createdAt
      };
    });
    res.json({ success: true, data: formatted });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.delete('/treaties/:id', async (req, res) => {
  try {
    await Treaty.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Treaty entry removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to delete treaty.' });
  }
});

router.get('/simulations', async (req, res) => {
  try {
    const sims = await Simulation.find().sort({ createdAt: -1 });
    const formatted = sims.map(s => {
      const doc = s.toObject ? s.toObject() : s;
      const from = doc.inputs?.from_country || doc.inputs?.from || 'IN';
      const to = doc.inputs?.to_country || doc.inputs?.to || 'Global';
      const incomeType = doc.inputs?.income_type || doc.inputs?.incomeType || 'Cross-Border';
      const savings = doc.output?.savings ?? doc.output?.domesticTax ?? 0;
      const amount = doc.inputs?.amount ?? doc.inputs?.gross_income ?? doc.output?.amount ?? 0;
      return {
        _id: doc._id,
        corridor: `${from} ➔ ${to}`,
        from,
        to,
        incomeType,
        structureType: incomeType,
        amount,
        savings,
        totalSavings: savings,
        createdAt: doc.createdAt
      };
    });
    res.json({ success: true, data: formatted });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── SERVICES & PRICING CRUD ──────────────────────────────────────
router.get('/services', async (req, res) => {
  try {
    await seedDefaultServices();
    const services = await ServicePricing.find().sort({ sortOrder: 1 });
    res.json({ success: true, data: services });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/services/all', async (req, res) => {
  try {
    await seedDefaultServices();
    const services = await ServicePricing.find().sort({ sortOrder: 1 });
    res.json({ success: true, data: services });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.post('/services', validateBody(serviceCreateSchema), async (req, res) => {
  try {
    const existing = await ServicePricing.findOne({ code: req.body.code });
    if (existing) return res.status(400).json({ success: false, message: 'Service code already exists' });
    const svc = await ServicePricing.create(req.body);
    res.status(201).json({ success: true, data: svc });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.put('/services/:id', validateBody(serviceCreateSchema.partial()), async (req, res) => {
  try {
    const updated = await ServicePricing.findByIdAndUpdate(
      req.params.id,
      { $set: { ...req.body, updatedAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Service not found' });
    res.json({ success: true, data: updated });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to update service.' });
  }
});

router.delete('/services/:id', async (req, res) => {
  try {
    await ServicePricing.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Service removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to remove service.' });
  }
});

// ── CORRIDORS CRUD ───────────────────────────────────────────────
router.get('/corridors', async (req, res) => {
  try {
    await seedDefaultCorridors();
    const corridors = await Corridor.find().sort({ fromCountry: 1, toCountry: 1 });
    res.json({ success: true, data: corridors });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.post('/corridors', validateBody(corridorSchema), async (req, res) => {
  try {
    const c = await Corridor.create(req.body);
    res.status(201).json({ success: true, data: c });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.put('/corridors/:id', validateBody(corridorSchema.partial()), async (req, res) => {
  try {
    const updated = await Corridor.findByIdAndUpdate(
      req.params.id,
      { $set: { ...req.body, updatedAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Corridor not found' });
    res.json({ success: true, data: updated });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to update corridor.' });
  }
});

router.delete('/corridors/:id', async (req, res) => {
  try {
    await Corridor.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Corridor removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to remove corridor.' });
  }
});

// ── CALCULATOR RULES ─────────────────────────────────────────────
router.get('/calculator-rules', async (req, res) => {
  try {
    let rules = await CalculatorRules.findOne().sort({ updatedAt: -1 });
    if (!rules) rules = await CalculatorRules.create({});
    res.json({ success: true, data: rules });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.put('/calculator-rules', validateBody(calcRulesSchema), async (req, res) => {
  try {
    const { defaultWhtRate, dtaaRate, gstRate, notes } = req.body;
    let rules = await CalculatorRules.findOne().sort({ updatedAt: -1 });
    if (!rules) {
      rules = await CalculatorRules.create({ defaultWhtRate, dtaaRate, gstRate, notes, updatedBy: req.user?.name || 'Admin' });
    } else {
      rules.defaultWhtRate = defaultWhtRate;
      rules.dtaaRate = dtaaRate;
      rules.gstRate = gstRate;
      rules.notes = notes;
      rules.updatedAt = new Date();
      rules.updatedBy = req.user?.name || 'Admin';
      await rules.save();
    }
    res.json({ success: true, data: rules });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── #14 DAILY BACKUP SNAPSHOT CONTROLS ───────────────────────────
router.get('/backups', async (req, res) => {
  try {
    res.json({ success: true, data: listBackups() });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.post('/backups', async (req, res) => {
  try {
    const snapshotInfo = await runBackup({ disconnectAfter: false });
    res.status(201).json({
      success: true,
      message: 'Encrypted off-site snapshot backup created successfully.',
      data: snapshotInfo,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// ── CUSTOMER FEEDBACK MANAGEMENT ─────────────────────────────────
router.get('/feedback', async (req, res) => {
  try {
    const list = await Feedback.find().sort({ createdAt: -1 });
    res.json({ success: true, data: list });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.delete('/feedback/:id', async (req, res) => {
  try {
    await Feedback.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Feedback entry removed' });
  } catch {
    res.status(400).json({ success: false, message: 'Failed to delete feedback entry.' });
  }
});

// ── DAILY USER ACQUISITION & CONVERSION ANALYTICS ────────────────
router.get('/analytics', async (req, res) => {
  try {
    const TZ = 'Asia/Kolkata';
    const dayFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const labelFormatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: TZ,
      day: 'numeric',
      month: 'short',
    });

    const todayKey = dayFormatter.format(new Date());
    const start30Days = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);

    const [signupAgg, onboardingAgg, serviceAgg] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: start30Days } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
            count: { $sum: 1 },
          },
        },
      ]),
      Onboarding.aggregate([
        {
          $match: {
            createdAt: { $gte: start30Days },
            isServiceEnquiry: { $ne: true },
            $or: [{ serviceCode: '' }, { serviceCode: null }, { serviceCode: { $exists: false } }],
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
            count: { $sum: 1 },
          },
        },
      ]),
      Onboarding.aggregate([
        {
          $match: {
            createdAt: { $gte: start30Days },
            $or: [{ isServiceEnquiry: true }, { serviceCode: { $exists: true, $nin: ['', null] } }],
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const toMap = (rows) => new Map(rows.map(r => [r._id, r.count]));
    const signupMap = toMap(signupAgg);
    const onboardingMap = toMap(onboardingAgg);
    const serviceMap = toMap(serviceAgg);

    const last30Days = [];
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = dayFormatter.format(d);
      last30Days.push({
        date: key,
        label: labelFormatter.format(d),
        signups: signupMap.get(key) || 0,
        onboardingLeads: onboardingMap.get(key) || 0,
        serviceEnquiries: serviceMap.get(key) || 0,
      });
    }

    const last7Days = last30Days.slice(-7);
    const sumField = (arr, key) => arr.reduce((acc, row) => acc + row[key], 0);
    const todayRow = last30Days.find(r => r.date === todayKey) || last30Days[last30Days.length - 1];

    res.json({
      success: true,
      data: {
        summary: {
          todaySignups: todayRow?.signups || 0,
          last7DaysSignups: sumField(last7Days, 'signups'),
          last30DaysSignups: sumField(last30Days, 'signups'),
          todayOnboarding: todayRow?.onboardingLeads || 0,
          last7DaysOnboarding: sumField(last7Days, 'onboardingLeads'),
          last30DaysOnboarding: sumField(last30Days, 'onboardingLeads'),
          todayServiceEnquiries: todayRow?.serviceEnquiries || 0,
          last7DaysServiceEnquiries: sumField(last7Days, 'serviceEnquiries'),
          last30DaysServiceEnquiries: sumField(last30Days, 'serviceEnquiries'),
        },
        last7Days,
        last30Days,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
