const mongoose = require("mongoose");

const onboardingSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, trim: true, lowercase: true, default: '' },
        phone: { type: String, trim: true, default: '' },
        role: { type: String, enum: ['Founder', 'CA', 'User'], default: 'User' },
        emailVerified: { type: Boolean, default: false },
        businessType: { type: String, default: 'Freelancer' },
        country: { type: String, default: 'India' },
        monthlyBilling: { type: String, default: '' },
        residenceCountry: { type: String, default: 'India' },
        clientCountries: { type: [String], default: ['USA'] },
        flowDirection: { type: String, default: 'I receive money from abroad' },
        serviceType: { type: String, default: 'Software / SaaS' },
        primaryCurrency: { type: String, default: 'USD' },
        annualVolume: { type: String, default: '$10k-$50k' },
        mapped_corridors: { type: [String], default: ['India -> USA'] },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        createdAt: { type: Date, default: Date.now }
    },
    { collection: 'onboarding' } // Explicitly matches the exact MongoDB collection
);

module.exports = mongoose.model("onboarding", onboardingSchema, "onboarding");
