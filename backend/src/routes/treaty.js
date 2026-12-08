const express = require('express');
const router = express.Router();
const Treaty = require('../models/treaty');
const Corridor = require('../models/corridor');
const auth = require('../middleware/auth');
const { REAL_TREATIES, REAL_CORRIDORS } = require('../data/worldTaxData');

// Auto-upgrade legacy placeholder demo treaties in MongoDB to real global treaties (preserves custom admin additions)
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

// GET /api/v1/treaties (Public access: real global bilateral treaties)
router.get('/v1/treaties', async (req, res) => {
  try {
    await syncRealTreatiesIfDemo();
    const { from, to, incomeType } = req.query;
    const filter = {};
    if (from) filter.from_country = from;
    if (to) filter.to_country = to;
    if (incomeType) filter.income_type = incomeType;
    const docs = await Treaty.find(filter).sort({ from_country: 1, to_country: 1, income_type: 1 });
    res.json(docs.map(formatTreaty));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET /api/corridors (Public read for Tax Corridor Maps synced with MongoDB)
router.get('/corridors', async (req, res) => {
  try {
    await syncRealCorridorsIfLegacy();
    const corridors = await Corridor.find({ status: { $ne: 'Inactive' } }).sort({ fromCountry: 1, toCountry: 1 });
    res.json({ success: true, data: corridors });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// POST /api/v1/treaties
router.post('/v1/treaties', auth, async (req, res) => {
  try {
    const { from, to, incomeType, article, domesticRate, treatyRate, status, legalNote } = req.body;
    const treaty = await Treaty.create({
      from_country: from,
      to_country: to,
      income_type: incomeType,
      article_no: article,
      domestic_rate: Number(domesticRate),
      wht_rate: Number(treatyRate),
      status: status || 'Active',
      source_reference: legalNote || `${from}-${to} DTAA`,
    });
    res.status(201).json(formatTreaty(treaty));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PUT /api/v1/treaties/:id
router.put('/v1/treaties/:id', auth, async (req, res) => {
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

    const treaty = await Treaty.findByIdAndUpdate(req.params.id, mapped, { new: true });
    if (!treaty) return res.status(404).json({ message: 'Treaty not found' });
    res.json(formatTreaty(treaty));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// DELETE /api/v1/treaties/:id
router.delete('/v1/treaties/:id', auth, async (req, res) => {
  try {
    const result = await Treaty.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ message: 'Treaty not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
