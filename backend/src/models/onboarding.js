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
        primaryCurrency: { type: String, default: 'INR' },
        annualVolume: { type: String, default: '₹10L - ₹50 Lakhs' },
        mapped_corridors: { type: [String], default: ['India -> USA'] },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

        // Service Enquiry & Encrypted KYC Fields (PAN, Aadhaar, Bank encrypted with AES-256-GCM)
        isServiceEnquiry: { type: Boolean, default: false },
        serviceCode: { type: String, default: '' },
        serviceName: { type: String, default: '' },
        servicePrice: { type: String, default: '' },
        companyName: { type: String, default: '' },
        monthlyCrossBorderIncome: { type: String, default: '' },
        panNumber: { type: String, default: '' },
        aadharNumber: { type: String, default: '' },
        bankAccount: { type: String, default: '' },
        gstNumber: { type: String, default: '' },
        filingNeeded: { type: [String], default: [] },
        remittanceAmount: { type: String, default: '' },
        preferredJurisdiction: { type: String, default: '' },
        annualTurnover: { type: String, default: '' },
        status: { type: String, default: 'Pending' },
        verificationStatus: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Pending' },
        notes: { type: String, default: '' },

        createdAt: { type: Date, default: Date.now }
    },
    { collection: 'onboarding' }
);

module.exports = mongoose.model("onboarding", onboardingSchema, "onboarding");
