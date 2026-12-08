const express = require('express');
const Treaty = require('../models/treaty');
const Simulation = require('../models/simulation');
const CalculatorRules = require('../models/calculatorRules');
const auth = require('../middleware/auth');
const {
  normalizeCode,
  classifyIncomeType,
  lookupGlobalTreatyRate,
} = require('../data/worldTaxData');
const router = express.Router();

function countryVariants(code) {
  const norm = normalizeCode(code);
  if (norm === 'AE') return ['AE', 'UAE'];
  if (norm === 'GB') return ['GB', 'UK'];
  return [norm, String(code || '').toUpperCase()];
}

// GET /api/treaties - dropdown list (Public)
router.get('/treaties', async (req, res) => {
  const { from, to } = req.query;
  const filter = {};
  if (from) filter.from_country = { $in: countryVariants(from) };
  if (to) filter.to_country = { $in: countryVariants(to) };
  const list = await Treaty.find(filter);
  res.json(list);
});

// POST /api/v1/tax/calculate (Public calculator — supports ALL world countries + free-text income type)
router.post('/v1/tax/calculate', auth, async (req, res) => {
  try {
    const { from = 'IN', to = 'US', income_type = 'Royalty', gross_income = 0 } = req.body;
    const gross = Number(gross_income);
    if (!Number.isFinite(gross) || gross <= 0) {
      return res.status(400).json({ message: 'Please enter a valid positive gross income amount' });
    }

    const fromVars = countryVariants(from);
    const toVars = countryVariants(to);
    const classifiedCategory = classifyIncomeType(income_type);

    // 1. Check MongoDB treaties first (matches both exact typed text or mapped DTAA category)
    const treaty = await Treaty.findOne({
      from_country: { $in: fromVars },
      to_country: { $in: toVars },
      $or: [
        { income_type: new RegExp(`^${String(income_type).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        { income_type: classifiedCategory },
      ],
    });

    let rules = null;
    try {
      rules = await CalculatorRules.findOne().sort({ updatedAt: -1 });
    } catch {}

    let resolved;
    if (treaty) {
      resolved = {
        domestic_rate: treaty.domestic_rate,
        wht_rate: treaty.wht_rate,
        treaty_article: treaty.article_no || 'DTAA',
        source_reference: treaty.source_reference || `${from}-${to} DTAA`,
        category: treaty.income_type,
        isFallback: false,
      };
    } else {
      // 2. Global world-country DTAA + statutory tax engine
      resolved = lookupGlobalTreatyRate(from, to, income_type, rules);
    }

    const domestic_tax = (gross * resolved.domestic_rate) / 100;
    const treaty_tax = (gross * resolved.wht_rate) / 100;
    const savings = Math.max(0, domestic_tax - treaty_tax);

    const output = {
      gross_income: gross,
      income_type: String(income_type).trim() || classifiedCategory,
      matched_category: resolved.category,
      domestic_tax,
      treaty_tax,
      tax_liability: treaty_tax,
      savings,
      treaty_article: resolved.treaty_article,
      wht_rate: resolved.wht_rate,
      domestic_rate: resolved.domestic_rate,
      source_reference: resolved.source_reference,
      isFallback: Boolean(resolved.isFallback),
    };

    if (req.user) {
      await Simulation.create({
        userId: req.user.id,
        inputs: {
          from_country: normalizeCode(from),
          to_country: normalizeCode(to),
          income_type: output.income_type,
          gross_income: gross,
        },
        output,
      });
    }

    res.json(output);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET /api/v1/tax/history
router.get('/v1/tax/history', auth, async (req, res) => {
  try {
    if (!req.user) return res.json([]);
    const list = await Simulation.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
