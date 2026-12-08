const express = require('express');
const router = express.Router();
const Treaty = require('../models/treaty');
const Corridor = require('../models/corridor');
const auth = require('../middleware/auth');
const { requireAuth, requireAdmin, requireAdminIP } = auth;
const { validateBody, z } = require('../middleware/security');
const { REAL_TREATIES, REAL_CORRIDORS } = require('../data/worldTaxData');

const treatySchema = z.object({
  from: z.string().min(2).max(20),
  to: z.string().min(2).max(20),
  incomeType: z.string().min(2).max(60),
  article: z.string().max(40).optional(),
  domesticRate: z.coerce.number().min(0).max(100),
  treatyRate: z.coerce.number().min(0).max(100),
  status: z.enum(['Active', 'Under Review', 'Suspended']).optional(),
  legalNote: z.string().max(500).optional(),
});

async function syncRealTreatiesIfDemo() {
  const existing = await Treaty.find().lean();
  const isAllLegacyDemo =
    existing.length === 0 ||
    (existing.length <= 22 && existing.every(t => /^IN-(US|SG|UAE|UK) DTAA$/.test(t.source_reference || '')));

  if (isAllLegacyDemo) {
    await Treaty.deleteMany({});
    await Treaty.insertMany(REAL_TREATIES);
  }
}

async function syncRealCorridorsIfLegacy() {
  const existing = await Corridor.find().lean();
  const isLegacySeed =
    existing.length === 0 ||
    (existing.length <= 5 && existing.every(c => !c.highlight && !c.notes));

  if (isLegacySeed) {
    await Corridor.deleteMany({});
    await Corridor.insertMany(REAL_CORRIDORS);
  }
}

function formatTreaty(doc) {
  const t = doc.toObject ? doc.toObject() : doc;
  return {
    _id: t._id,
    from: t.from_country,
    to: t.to_country,
    incomeType: t.income_type,
    article: t.article_no || '',
    domesticRate: t.domestic_rate,
    treatyRate: t.wht_rate,
    status: t.status || 'Active',
    legalNote: t.source_reference || t.legal_note || ''
  };
}

// GET /api/v1/treaties (Public safe catalog: real global bilateral treaties)
router.get('/v1/treaties', async (req, res) => {
  try {
    await syncRealTreatiesIfDemo();
    const { from, to, incomeType } = req.query;
    const filter = {};
    if (from) filter.from_country = String(from);
    if (to) filter.to_country = String(to);
    if (incomeType) filter.income_type = String(incomeType);
    const docs = await Treaty.find(filter).sort({ from_country: 1, to_country: 1, income_type: 1 });
    res.json(docs.map(formatTreaty));
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// GET /api/corridors (Public safe catalog for Tax Corridor Maps)
router.get('/corridors', async (req, res) => {
  try {
    await syncRealCorridorsIfLegacy();
    const corridors = await Corridor.find({ status: { $ne: 'Inactive' } }).sort({ fromCountry: 1, toCountry: 1 });
    res.json({ success: true, data: corridors });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// POST /api/v1/treaties (Admin only + IP check)
router.post('/v1/treaties', requireAuth, requireAdmin, requireAdminIP, validateBody(treatySchema), async (req, res) => {
  try {
    const { from, to, incomeType, article, domesticRate, treatyRate, status, legalNote } = req.body;
    const treaty = await Treaty.create({
      from_country: from,
      to_country: to,
      income_type: incomeType,
      article_no: article || '',
      domestic_rate: Number(domesticRate),
      wht_rate: Number(treatyRate),
      status: status || 'Active',
      source_reference: legalNote || `${from}-${to} DTAA`,
    });
    res.status(201).json(formatTreaty(treaty));
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// PUT /api/v1/treaties/:id (Admin only + IP check)
router.put('/v1/treaties/:id', requireAuth, requireAdmin, requireAdminIP, validateBody(treatySchema.partial()), async (req, res) => {
  try {
    const { from, to, incomeType, article, domesticRate, treatyRate, status, legalNote } = req.body;
    const mapped = {};
    if (from !== undefined) mapped.from_country = from;
    if (to !== undefined) mapped.to_country = to;
    if (incomeType !== undefined) mapped.income_type = incomeType;
    if (article !== undefined) mapped.article_no = article;
    if (domesticRate !== undefined) mapped.domestic_rate = Number(domesticRate);
    if (treatyRate !== undefined) mapped.wht_rate = Number(treatyRate);
    if (status !== undefined) mapped.status = status;
    if (legalNote !== undefined) mapped.source_reference = legalNote;

    const treaty = await Treaty.findByIdAndUpdate(req.params.id, { $set: mapped }, { new: true });
    if (!treaty) return res.status(404).json({ message: 'Treaty not found' });
    res.json(formatTreaty(treaty));
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// DELETE /api/v1/treaties/:id (Admin only + IP check)
router.delete('/v1/treaties/:id', requireAuth, requireAdmin, requireAdminIP, async (req, res) => {
  try {
    const result = await Treaty.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ message: 'Treaty not found' });
    res.json({ message: 'Deleted successfully' });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
