const ServicePricing = require('../models/servicePricing');
const Corridor = require('../models/corridor');
const { Coupon } = require('../models/coupon');
const { REAL_CORRIDORS } = require('../data/worldTaxData');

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

async function seedDefaultCorridors() {
  const existing = await Corridor.find().lean();
  const isLegacy = existing.length === 0 || (existing.length <= 5 && existing.every(c => !c.highlight && !c.notes));
  if (!isLegacy) return;
  await Corridor.deleteMany({});
  await Corridor.insertMany(REAL_CORRIDORS);
}

async function seedDefaultCoupons() {
  const count = await Coupon.countDocuments();
  if (count > 0) return;
  await Coupon.insertMany([
    { code: 'TAXGLOBE10', discountPercent: 10, maxDiscountInr: 5000, active: true },
    { code: 'FOUNDER15', discountPercent: 15, maxDiscountInr: 10000, active: true },
  ]);
}

module.exports = {
  seedDefaultServices,
  seedDefaultCorridors,
  seedDefaultCoupons,
};
