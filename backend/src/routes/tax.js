const express = require('express');
const Treaty = require('../models/treaty');
const Simulation = require('../models/simulation');
const CalculatorRules = require('../models/calculatorRules');
const auth = require('../middleware/auth');
const { requireAuth, requireSelfOrAdmin } = auth;
const { validateBody, z } = require('../middleware/security');
const {
  normalizeCode,
  classifyIncomeType,
  lookupGlobalTreatyRate,
} = require('../data/worldTaxData');
const router = express.Router();

const calculateTaxSchema = z.object({
  from: z.string().min(2).max(40).default('IN'),
  to: z.string().min(2).max(40).default('US'),
  income_type: z.string().min(1, 'Income type is required').max(120),
  gross_income: z.coerce.number().positive('Income amount must be greater than 0').max(1e13),
});

function countryVariants(code) {
  const norm = normalizeCode(code);
  if (norm === 'AE') return ['AE', 'UAE'];
  if (norm === 'GB') return ['GB', 'UK'];
  return [norm, String(code || '').toUpperCase()];
}

router.get('/treaties', async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = {};
    if (from) filter.from_country = { $in: countryVariants(from) };
    if (to) filter.to_country = { $in: countryVariants(to) };
    const list = await Treaty.find(filter);
    res.json(list);
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// POST /api/v1/tax/calculate (ALL 196 world countries + free-text income type, validated with Zod)
router.post('/v1/tax/calculate', auth, validateBody(calculateTaxSchema), async (req, res) => {
  try {
    const { from, to, income_type, gross_income } = req.body;
    const gross = Number(gross_income);

    const fromVars = countryVariants(from);
    const toVars = countryVariants(to);
    const classifiedCategory = classifyIncomeType(income_type);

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
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/v1/tax/history', requireAuth, async (req, res) => {
  try {
    const list = await Simulation.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(list);
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/v1/tax/history/:userId', requireAuth, requireSelfOrAdmin('userId'), async (req, res) => {
  try {
    const list = await Simulation.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(list);
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
