const express = require('express');
const Treaty = require('../models/treaty');
const Simulation = require('../models/simulation');
const auth = require('../middleware/auth');
const { requireAuth } = auth;
const { validateBody, z } = require('../middleware/security');
const router = express.Router();

const calcSchema = z.object({
  from_country: z.string().min(2).max(20),
  to_country: z.string().min(2).max(20),
  income_type: z.string().min(2).max(50),
  amount: z.coerce.number().positive('Amount must be greater than 0').max(1e13),
});

router.post('/calculate', auth, validateBody(calcSchema), async (req, res) => {
  try {
    let { from_country, to_country, income_type, amount } = req.body;

    if (from_country === 'AE') from_country = 'UAE';
    if (to_country === 'AE') to_country = 'UAE';

    const treaty = await Treaty.findOne({ from_country, to_country, income_type });
    if (!treaty) {
      return res.status(404).json({ message: `Treaty not found for ${from_country} → ${to_country} (${income_type})` });
    }

    const domesticTax = (amount * treaty.domestic_rate) / 100;
    const treatyTax = (amount * treaty.wht_rate) / 100;
    const savings = domesticTax - treatyTax;
    const netAmount = amount - treatyTax;

    const output = {
      amount,
      domestic_rate: treaty.domestic_rate,
      wht_rate: treaty.wht_rate,
      domesticTax,
      treatyTax,
      savings,
      netAmount,
      article_no: treaty.article_no,
      source_reference: treaty.source_reference
    };

    if (req.user) {
      await Simulation.create({ userId: req.user.id, inputs: req.body, output });
    }

    res.json(output);
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    const list = await Simulation.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json(list);
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
