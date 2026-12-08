const express = require('express');
const router = express.Router();
const { validateBody, z } = require('../middleware/security');
const { buildDynamicHoldCoSimulation, normalizeCode } = require('../data/worldTaxData');

const simulateSchema = z.object({
  customer_location: z.string().min(2).max(40).default('US'),
  investor_location: z.string().min(2).max(40).default('US'),
  founder_location: z.string().min(2).max(40).default('IN'),
  business_type: z.string().min(2).max(60).default('SaaS'),
});

// POST /api/structure/simulate (Dynamic for ALL world countries, Zod-validated)
router.post('/simulate', validateBody(simulateSchema), async (req, res) => {
  try {
    const { customer_location, investor_location, founder_location, business_type } = req.body;

    const structures = buildDynamicHoldCoSimulation({
      customer_location: normalizeCode(customer_location),
      investor_location: normalizeCode(investor_location),
      founder_location: normalizeCode(founder_location),
      business_type,
    });

    res.json({
      inputs: {
        customer_location: normalizeCode(customer_location),
        investor_location: normalizeCode(investor_location),
        founder_location: normalizeCode(founder_location),
        business_type,
      },
      structures,
    });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
