const express = require('express');
const router = express.Router();
const Onboarding = require('../models/onboarding');
const ServicePricing = require('../models/servicePricing');
const User = require('../models/user');
const auth = require('../middleware/auth');
const { requireAuth, requireAdmin, requireAdminIP } = auth;
const {
  validateBody,
  parsePriceInr,
  PAN_REGEX,
  AADHAAR_REGEX,
  MOBILE_REGEX,
  GST_REGEX,
  z,
} = require('../middleware/security');
const { encryptSensitive } = require('../utils/cryptoVault');
const { seedDefaultServices } = require('../utils/seedDefaults');

const optionalUpperRegex = (regex, message) =>
  z.string().optional().default('').transform(v => v.trim().toUpperCase())
    .refine(v => !v || regex.test(v), message);

const optionalDigitsRegex = (regex, message) =>
  z.string().optional().default('').transform(v => v.replace(/\s+/g, '').trim())
    .refine(v => !v || regex.test(v), message);

const onboardingSchema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  email: z.string().email('Valid email is required').max(150),
  phone: z.string().min(8, 'Valid mobile number is required').max(25)
    .refine(v => MOBILE_REGEX.test(v.trim()), 'Enter a valid 10-15 digit mobile number'),
  role: z.enum(['Founder', 'CA', 'User']).optional().default('User'),
  emailVerified: z.boolean().refine(v => v === true, 'Email must be verified via OTP before submitting'),
  businessType: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  monthlyBilling: z.string().max(80).optional(),
  residenceCountry: z.string().max(80).optional(),
  clientCountries: z.array(z.string().max(80)).optional(),
  flowDirection: z.string().max(80).optional(),
  serviceType: z.string().max(80).optional(),
  primaryCurrency: z.string().max(20).optional(),
  annualVolume: z.string().max(80).optional(),
  panNumber: optionalUpperRegex(PAN_REGEX, 'PAN must follow format ABCDE1234F'),
  aadharNumber: optionalDigitsRegex(AADHAAR_REGEX, 'Aadhaar must be exactly 12 digits'),
  bankAccount: z.string().max(34).optional().default(''),
  gstNumber: optionalUpperRegex(GST_REGEX, 'GSTIN must be a valid 15-character GST number'),
});

const enquirySchema = z.object({
  name: z.string().min(1, 'Full Name is required').max(120),
  email: z.string().email('Valid email address is required').max(150),
  phone: z.string().min(8, 'Valid mobile/WhatsApp number is required').max(25)
    .refine(v => MOBILE_REGEX.test(v.trim()), 'Enter a valid 10-15 digit mobile number'),
  companyName: z.string().max(120).optional().default(''),
  serviceCode: z.string().min(2).max(20).default('SRV-01'),
  quantity: z.coerce.number().int().positive('Quantity must be greater than 0').max(100).optional().default(1),
  monthlyCrossBorderIncome: z.string().max(60).optional().default(''),
  panNumber: optionalUpperRegex(PAN_REGEX, 'PAN must follow format ABCDE1234F'),
  aadharNumber: optionalDigitsRegex(AADHAAR_REGEX, 'Aadhaar must be exactly 12 digits'),
  filingNeeded: z.union([z.array(z.string().max(60)), z.string().max(60)]).optional(),
  remittanceAmount: z.string().max(60).optional().default(''),
  businessType: z.string().max(80).optional(),
  preferredJurisdiction: z.string().max(80).optional().default(''),
  annualTurnover: z.string().max(60).optional().default(''),
});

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

// POST /api/onboarding — Validates PAN/Aadhaar/Mobile/GST & encrypts sensitive fields (AES-256-GCM)
router.post('/onboarding', auth, validateBody(onboardingSchema), async (req, res) => {
  try {
    const {
      name, email, phone, role, emailVerified,
      businessType, country, monthlyBilling,
      residenceCountry, clientCountries, flowDirection,
      serviceType, primaryCurrency, annualVolume,
      panNumber, aadharNumber, bankAccount, gstNumber,
    } = req.body;

    const finalResidence = residenceCountry || country || 'India';
    const finalClients = Array.isArray(clientCountries) && clientCountries.length > 0 ? clientCountries : ['USA'];
    const finalFlow = flowDirection || 'I receive money from abroad';
    const { mapped_corridors, tracked_dtaa, tracked_message } = buildCorridors(finalResidence, finalClients, finalFlow);

    const saved = await new Onboarding({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      role: role || 'User',
      emailVerified,
      businessType: serviceType || businessType || 'Software / SaaS',
      country: finalResidence,
      monthlyBilling: annualVolume || monthlyBilling || '',
      residenceCountry: finalResidence,
      clientCountries: finalClients,
      flowDirection: finalFlow,
      serviceType: serviceType || 'Software / SaaS',
      primaryCurrency: primaryCurrency || 'INR',
      annualVolume: annualVolume || '₹10L - ₹50 Lakhs',
      mapped_corridors,
      panNumber: panNumber ? encryptSensitive(panNumber) : '',
      aadharNumber: aadharNumber ? encryptSensitive(aadharNumber) : '',
      bankAccount: bankAccount ? encryptSensitive(bankAccount) : '',
      gstNumber: gstNumber || '',
      verificationStatus: 'Pending',
      userId: req.user ? req.user.id : null,
    }).save();

    if (req.user && req.user.id) {
      await User.findByIdAndUpdate(req.user.id, {
        mapped_corridors,
        crossBorderDetails: {
          residenceCountry: finalResidence,
          clientCountries: finalClients,
          flowDirection: finalFlow,
          serviceType: serviceType || 'Software / SaaS',
          primaryCurrency: primaryCurrency || 'INR',
          annualVolume: annualVolume || '₹10L - ₹50 Lakhs'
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
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// POST /api/onboarding/enquiry — Server-verified service price & encrypted PAN/Aadhaar
router.post('/onboarding/enquiry', auth, validateBody(enquirySchema), async (req, res) => {
  try {
    await seedDefaultServices();

    const {
      name, email, phone, companyName, serviceCode, quantity,
      monthlyCrossBorderIncome, panNumber, aadharNumber, filingNeeded,
      remittanceAmount, businessType, preferredJurisdiction, annualTurnover,
    } = req.body;

    const serviceDoc = await ServicePricing.findOne({ code: serviceCode, status: 'Active' });
    if (!serviceDoc) {
      return res.status(400).json({ success: false, message: 'Invalid or inactive service package selected.' });
    }

    const authoritativeUnitPrice = parsePriceInr(serviceDoc.price);
    const totalPriceDisplay = quantity > 1 && authoritativeUnitPrice > 0
      ? `₹${(authoritativeUnitPrice * quantity).toLocaleString('en-IN')} (${quantity}x)`
      : `${serviceDoc.price}${serviceDoc.priceSuffix ? ` ${serviceDoc.priceSuffix}` : ''}`;

    let mapped_corridors = ['India -> USA'];
    let clientCountries = ['USA'];
    if (preferredJurisdiction) {
      mapped_corridors = [`India -> ${preferredJurisdiction}`];
      clientCountries = [preferredJurisdiction];
    }

    const newEnquiry = new Onboarding({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role: 'User',
      emailVerified: false,
      businessType: businessType || (serviceDoc.code === 'SRV-01' ? 'Pro SaaS' : serviceDoc.code === 'SRV-02' ? 'Statutory Filing' : 'HoldCo Setup'),
      country: 'India',
      residenceCountry: 'India',
      clientCountries,
      flowDirection: 'I receive money from abroad',
      serviceType: serviceDoc.name,
      annualVolume: annualTurnover || monthlyCrossBorderIncome || remittanceAmount || '',
      monthlyBilling: annualTurnover || monthlyCrossBorderIncome || remittanceAmount || '',
      mapped_corridors,
      userId: req.user ? req.user.id : null,
      isServiceEnquiry: true,
      serviceCode: serviceDoc.code,
      serviceName: serviceDoc.name,
      servicePrice: totalPriceDisplay,
      companyName: companyName.trim(),
      monthlyCrossBorderIncome,
      panNumber: panNumber ? encryptSensitive(panNumber) : '',
      aadharNumber: aadharNumber ? encryptSensitive(aadharNumber) : '',
      filingNeeded: Array.isArray(filingNeeded) ? filingNeeded : (filingNeeded ? [filingNeeded] : []),
      remittanceAmount,
      preferredJurisdiction,
      annualTurnover,
      status: 'Pending Callback',
      verificationStatus: 'Pending',
    });

    const saved = await newEnquiry.save();

    res.status(201).json({
      success: true,
      message: 'Thank you! Our team will contact you within 24 hours.',
      data: saved,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// GET /api/onboarding/my — RLS: Authenticated user sees ONLY their own leads
router.get('/onboarding/my', requireAuth, async (req, res) => {
  try {
    const mine = await Onboarding.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, count: mine.length, data: mine });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// GET /api/onboarding/:id — IDOR protection
router.get('/onboarding/:id', requireAuth, async (req, res) => {
  try {
    const doc = await Onboarding.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    if (req.user.role !== 'Admin' && (!doc.userId || String(doc.userId) !== String(req.user.id))) {
      return res.status(403).json({ success: false, message: 'Forbidden: access denied' });
    }
    res.json({ success: true, data: doc });
  } catch {
    res.status(400).json({ success: false, message: 'Invalid record identifier.' });
  }
});

// GET /api/onboarding — Admin only + IP check
router.get('/onboarding', requireAuth, requireAdmin, requireAdminIP, async (req, res) => {
  try {
    const all = await Onboarding.find().sort({ createdAt: -1 });
    res.json({ success: true, count: all.length, data: all });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// DELETE /api/onboarding/:id — Owner or Admin only (IDOR 403)
router.delete('/onboarding/:id', requireAuth, async (req, res) => {
  try {
    const doc = await Onboarding.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    if (req.user.role !== 'Admin' && (!doc.userId || String(doc.userId) !== String(req.user.id))) {
      return res.status(403).json({ success: false, message: 'Forbidden: cannot delete another user record' });
    }
    await Onboarding.deleteOne({ _id: doc._id });
    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch {
    res.status(400).json({ success: false, message: 'Unable to delete record.' });
  }
});

module.exports = router;
