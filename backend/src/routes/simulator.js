const express = require('express');
const router = express.Router();
const { buildDynamicHoldCoSimulation, normalizeCode } = require('../data/worldTaxData');

// POST /api/structure/simulate (Dynamic for ALL world countries)
router.post('/simulate', async (req, res) => {
  try {
    const {
      customer_location = 'US',
      investor_location = 'US',
      founder_location = 'IN',
      business_type = 'SaaS',
    } = req.body;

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
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
