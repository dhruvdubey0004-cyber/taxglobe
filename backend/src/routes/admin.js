// backend/src/routes/admin.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const User = require('../models/user');
const Onboarding = require('../models/onboarding');
const OTP = require('../models/otp');
const Treaty = require('../models/treaty');
const Simulation = require('../models/simulation');
const ServicePricing = require('../models/servicePricing');
const Corridor = require('../models/corridor');
const CalculatorRules = require('../models/calculatorRules');
const { REAL_CORRIDORS, REAL_TREATIES } = require('../data/worldTaxData');

// Helper – allow only admin users
function requireAdmin(req, res, next) {
  if (req.user && req.user.role === 'Admin') return next();
  return res.status(403).json({ success: false, message: 'Admin only' });
}

// ── SEED helper: seed default services if none exist ──────────────
async function seedDefaultServices() {
  const count = await ServicePricing.countDocuments();
  if (count > 0) return;
  await ServicePricing.insertMany([
    {
      code: 'SRV-01',
      name: 'Pro SaaS - Subscription',
      price: '₹4,999',
      priceSuffix: 'starting',
      description: 'Complete cross-border tax intelligence engine for SaaS founders, digital exports & IT agencies.',
      features: ['DTAA Treaty Checker', 'WHT Calculator', 'Corridor Explorer', 'Treaty Rules Access'],
      ctaText: 'Start Subscription',
      badge: 'MOST POPULAR',
      badgeColor: 'emerald',
      status: 'Active',
      sortOrder: 1,
    },
    {
      code: 'SRV-02',
      name: 'Statutory Filing Kits',
      price: '₹25,000',
      priceSuffix: 'per filing kit',
      description: 'CA-certified statutory tax filing packages for zero-withholding remittance and RBI compliance.',
      features: ['TRC Assistance', 'Form 15CA/CB', 'Form 10F', 'Compliance Documents'],
      ctaText: 'Buy Filing Kit',
      badge: '',
      badgeColor: 'emerald',
      status: 'Active',
      sortOrder: 2,
    },
    {
      code: 'SRV-03',
      name: 'Turnkey HoldCo Setup',
      price: '₹2,50,000',
      priceSuffix: 'all-inclusive setup',
      description: 'End-to-end offshore holding company incorporation and global multi-tier tax optimization.',
      features: ['Singapore / Dubai / US Company Formation', 'Bank Account Opening', 'Full Setup in 14 days', '1-Year Support'],
      ctaText: 'Book Free Consultation',
      badge: 'PREMIUM',
      badgeColor: 'purple',
      status: 'Active',
      sortOrder: 3,
    },
  ]);
}

// ── SEED helper: seed real-world global corridors if none or legacy ────
async function seedDefaultCorridors() {
  const existing = await Corridor.find().lean();
  const isLegacy = existing.length === 0 || (existing.length <= 5 && existing.every(c => !c.highlight && !c.notes));
  if (!isLegacy) return;
  await Corridor.deleteMany({});
  await Corridor.insertMany(REAL_CORRIDORS);
}

// ── OVERALL STATS ────────────────────────────────────────────────
router.get('/stats', auth, requireAdmin, async (req, res) => {
  try {
    const [userCount, onboardingCount, verifiedOnboardingCount, otpCount, treatyCount, simulationCount] = await Promise.all([
      User.countDocuments(),
      Onboarding.countDocuments(),
      Onboarding.countDocuments({ emailVerified: true }),
      OTP.countDocuments(),
      Treaty.countDocuments(),
      Simulation.countDocuments()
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
          otps: otpCount,
          treaties: treatyCount,
          simulations: simulationCount
        },
        usersByRole,
        leadsByBusinessType
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── USERS ────────────────────────────────────────────────────────
router.get('/users', auth, requireAdmin, async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ success: true, data: users });
});

// POST /api/admin/users — Create a new user
router.post('/users', auth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const validRoles = ['User', 'Founder', 'CA', 'Admin'];
    const userRole = validRoles.includes(role) ? role : 'User';

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: userRole,
    });

    const userObj = newUser.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: userObj,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/users/:id/role', auth, requireAdmin, async (req, res) => {
  const { role } = req.body;
  if (!['User', 'Founder', 'CA', 'Admin'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
  res.json({ success: true, data: user });
});

router.delete('/users/:id', auth, requireAdmin, async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'User removed' });
});

// ── ONBOARDING PROFILES ───────────────────────────────────────────
router.get('/onboarding', auth, requireAdmin, async (req, res) => {
  const profiles = await Onboarding.find().sort({ createdAt: -1 });
  res.json({ success: true, data: profiles });
});

router.delete('/onboarding/:id', auth, requireAdmin, async (req, res) => {
  await Onboarding.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Onboarding entry removed' });
});

// PATCH /api/admin/onboarding/:id — update status and notes (for service leads)
router.patch('/onboarding/:id', auth, requireAdmin, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const updateFields = {};
    if (status !== undefined) updateFields.status = status;
    if (notes !== undefined) updateFields.notes = notes;

    const updated = await Onboarding.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Entry not found' });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── OTP LOGS (debug / audit) ───────────────────────────────────────
router.get('/otps', auth, requireAdmin, async (req, res) => {
  const otps = await OTP.find().sort({ createdAt: -1 });
  res.json({ success: true, data: otps });
});

router.delete('/otps/:id', auth, requireAdmin, async (req, res) => {
  await OTP.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'OTP entry removed' });
});

// ── DATA: TREATIES & SIMULATIONS ────────────────────────
router.get('/treaties', auth, requireAdmin, async (req, res) => {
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
});

router.delete('/treaties/:id', auth, requireAdmin, async (req, res) => {
  await Treaty.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Treaty entry removed' });
});

router.get('/simulations', auth, requireAdmin, async (req, res) => {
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
});

// ── SERVICES & PRICING ────────────────────────────────────────────
// Public read (no auth) so ServicesPage can fetch live prices
router.get('/services', async (req, res) => {
  try {
    await seedDefaultServices();
    const services = await ServicePricing.find({ status: 'Active' }).sort({ sortOrder: 1 });
    res.json({ success: true, data: services });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin: list all (including inactive)
router.get('/services/all', auth, requireAdmin, async (req, res) => {
  try {
    await seedDefaultServices();
    const services = await ServicePricing.find().sort({ sortOrder: 1 });
    res.json({ success: true, data: services });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/services', auth, requireAdmin, async (req, res) => {
  try {
    const { code, name, price, priceSuffix, description, features, ctaText, badge, badgeColor, status, sortOrder } = req.body;
    if (!code || !name || !price) {
      return res.status(400).json({ success: false, message: 'code, name and price are required' });
    }
    const existing = await ServicePricing.findOne({ code });
    if (existing) return res.status(400).json({ success: false, message: 'Service code already exists' });

    const svc = await ServicePricing.create({
      code, name, price,
      priceSuffix: priceSuffix || '',
      description: description || '',
      features: Array.isArray(features) ? features : [],
      ctaText: ctaText || 'Get Started',
      badge: badge || '',
      badgeColor: badgeColor || 'emerald',
      status: status || 'Active',
      sortOrder: sortOrder || 0,
    });
    res.status(201).json({ success: true, data: svc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/services/:id', auth, requireAdmin, async (req, res) => {
  try {
    const { name, price, priceSuffix, description, features, ctaText, badge, badgeColor, status, sortOrder } = req.body;
    const updated = await ServicePricing.findByIdAndUpdate(
      req.params.id,
      { $set: { name, price, priceSuffix, description, features, ctaText, badge, badgeColor, status, sortOrder, updatedAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Service not found' });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/services/:id', auth, requireAdmin, async (req, res) => {
  await ServicePricing.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Service removed' });
});

// ── CORRIDORS ─────────────────────────────────────────────────────
router.get('/corridors', auth, requireAdmin, async (req, res) => {
  try {
    await seedDefaultCorridors();
    const corridors = await Corridor.find().sort({ fromCountry: 1, toCountry: 1 });
    res.json({ success: true, data: corridors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/corridors', auth, requireAdmin, async (req, res) => {
  try {
    const { fromCountry, toCountry, fromCode, toCode, whtRate, dtaaRate, highlight, notes, status } = req.body;
    if (!fromCountry || !toCountry) {
      return res.status(400).json({ success: false, message: 'fromCountry and toCountry are required' });
    }
    const c = await Corridor.create({
      fromCountry,
      toCountry,
      fromCode: fromCode || '',
      toCode: toCode || '',
      whtRate: whtRate || '',
      dtaaRate: dtaaRate || '',
      highlight: highlight || '',
      notes: notes || '',
      status: status || 'Active',
    });
    res.status(201).json({ success: true, data: c });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/corridors/:id', auth, requireAdmin, async (req, res) => {
  try {
    const { fromCountry, toCountry, fromCode, toCode, whtRate, dtaaRate, highlight, notes, status } = req.body;
    const updated = await Corridor.findByIdAndUpdate(
      req.params.id,
      { $set: { fromCountry, toCountry, fromCode, toCode, whtRate, dtaaRate, highlight, notes, status, updatedAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Corridor not found' });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/corridors/:id', auth, requireAdmin, async (req, res) => {
  await Corridor.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Corridor removed' });
});

// ── CALCULATOR RULES ──────────────────────────────────────────────
// Public read so Calculator page can fetch live rules
router.get('/calculator-rules', async (req, res) => {
  try {
    let rules = await CalculatorRules.findOne().sort({ updatedAt: -1 });
    if (!rules) {
      rules = await CalculatorRules.create({});
    }
    res.json({ success: true, data: rules });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/calculator-rules', auth, requireAdmin, async (req, res) => {
  try {
    const { defaultWhtRate, dtaaRate, gstRate, notes } = req.body;
    let rules = await CalculatorRules.findOne().sort({ updatedAt: -1 });
    if (!rules) {
      rules = await CalculatorRules.create({ defaultWhtRate, dtaaRate, gstRate, notes, updatedBy: req.user?.name || 'Admin' });
    } else {
      rules.defaultWhtRate = defaultWhtRate ?? rules.defaultWhtRate;
      rules.dtaaRate = dtaaRate ?? rules.dtaaRate;
      rules.gstRate = gstRate ?? rules.gstRate;
      rules.notes = notes ?? rules.notes;
      rules.updatedAt = new Date();
      rules.updatedBy = req.user?.name || 'Admin';
      await rules.save();
    }
    res.json({ success: true, data: rules });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
