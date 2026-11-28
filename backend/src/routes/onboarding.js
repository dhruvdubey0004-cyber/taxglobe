const express = require('express');
const router = express.Router();
const Onboarding = require('../models/onboarding');
const User = require('../models/user');
const auth = require('../middleware/auth');

function buildCorridors(residenceCountry, clientCountries, flowDirection) {
  const resCountry = (residenceCountry || 'India').trim() || 'India';
  const clients = Array.isArray(clientCountries) && clientCountries.length > 0
    ? clientCountries
    : ['USA'];

  const corridors = [];
  const dtaaSet = new Set();

  for (const client of clients) {
    if (flowDirection === 'Both') {
      corridors.push(`${resCountry} -> ${client}`);
      corridors.push(`${client} -> ${resCountry}`);
    } else if (flowDirection === 'I pay money abroad') {
      corridors.push(`${resCountry} -> ${client}`);
    } else {
      corridors.push(`${resCountry} -> ${client}`);
    }
    dtaaSet.add(`${resCountry}-${client} DTAA`);
  }

  return {
    mapped_corridors: [...new Set(corridors)],
    tracked_dtaa: Array.from(dtaaSet),
    tracked_message: `For you, we will track: ${Array.from(dtaaSet).join(', ')}`
  };
}

// POST /api/onboarding - Form save hoga (user-scoped)
router.post('/onboarding', auth, async (req, res) => {
  try {
    const {
      name, email, phone, role, emailVerified,
      businessType, country, monthlyBilling,
      residenceCountry, clientCountries, flowDirection,
      serviceType, primaryCurrency, annualVolume
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }
    if (!emailVerified) {
      return res.status(400).json({ success: false, message: 'Email must be verified via OTP before submitting' });
    }

    const finalResidence = residenceCountry || country || 'India';
    const finalClients = Array.isArray(clientCountries) && clientCountries.length > 0 ? clientCountries : ['USA'];
    const finalFlow = flowDirection || 'I receive money from abroad';
    const { mapped_corridors, tracked_dtaa, tracked_message } = buildCorridors(finalResidence, finalClients, finalFlow);

    const saved = await new Onboarding({
      name,
      email,
      phone,
      role: role || 'User',
      emailVerified,
      businessType: serviceType || businessType || 'Software / SaaS',
      country: finalResidence,
      monthlyBilling: annualVolume || monthlyBilling || '',
      residenceCountry: finalResidence,
      clientCountries: finalClients,
      flowDirection: finalFlow,
      serviceType: serviceType || 'Software / SaaS',
      primaryCurrency: primaryCurrency || 'USD',
      annualVolume: annualVolume || '$10k-$50k',
      mapped_corridors,
      userId: req.user ? req.user.id : null
    }).save();

    if (req.user && req.user.id) {
      await User.findByIdAndUpdate(req.user.id, {
        mapped_corridors,
        crossBorderDetails: {
          residenceCountry: finalResidence,
          clientCountries: finalClients,
          flowDirection: finalFlow,
          serviceType: serviceType || 'Software / SaaS',
          primaryCurrency: primaryCurrency || 'USD',
          annualVolume: annualVolume || '$10k-$50k'
        }
      });
    }

    res.status(201).json({
      success: true,
      data: saved,
      mapped_corridors,
      tracked_dtaa,
      tracked_message
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/onboarding - Only Admin can view leads
router.get('/onboarding', auth, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Access denied: Admin only' });
    }

    const all = await Onboarding.find().sort({ createdAt: -1 });
    res.json({ success: true, count: all.length, data: all });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/onboarding/:id - Delete a specific lead
router.delete('/onboarding/:id', auth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    let filter = { _id: req.params.id, userId: req.user.id };
    if (req.user.role === 'Admin') {
      filter = { _id: req.params.id };
    }

    const deleted = await Onboarding.findOneAndDelete(filter);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Lead not found or permission denied' });
    }

    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;