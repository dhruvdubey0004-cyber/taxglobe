import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Check, Sparkles, Building2, User, Mail, Phone,
  CreditCard, CheckCircle2, ShieldCheck, AlertCircle, Loader2,
  FileText, Globe2, HelpCircle
} from 'lucide-react';
import { apiFetch, MOBILE_REGEX, PAN_REGEX, AADHAAR_REGEX } from '../utils';
import { trackEvent } from '../utils/analytics';

export default function ServiceEnquiryModal({ service, isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    // SRV-01
    monthlyCrossBorderIncome: '<10L',
    // SRV-02
    panNumber: '',
    aadharNumber: '',
    filingNeeded: ['TRC', 'Form 15CA/CB'],
    remittanceAmount: '',
    // SRV-03
    businessType: 'SaaS',
    preferredJurisdiction: 'Singapore',
    annualTurnover: '₹80 Lakhs - ₹4 Crore',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  // Pre-fill user details if logged in
  useEffect(() => {
    try {
      const stored = localStorage.getItem('taxglobe_user');
      if (stored) {
        const u = JSON.parse(stored);
        setFormData(prev => ({
          ...prev,
          name: prev.name || u.name || '',
          email: prev.email || u.email || '',
        }));
      }
    } catch (e) {
      // ignore
    }
  }, [isOpen]);

  // Reset modal state when opened with a new service
  useEffect(() => {
    if (isOpen) {
      setError('');
      setIsSuccess(false);
    }
  }, [isOpen, service?.code]);

  if (!isOpen || !service) return null;

  const handleCheckboxToggle = (item) => {
    setFormData(prev => {
      const exists = prev.filingNeeded.includes(item);
      const updated = exists
        ? prev.filingNeeded.filter(x => x !== item)
        : [...prev.filingNeeded, item];
      return { ...prev, filingNeeded: updated };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Please provide your Full Name.');
      return;
    }
    if (!formData.email.trim()) {
      setError('Please provide a valid Email address.');
      return;
    }
    if (!formData.phone.trim() || !MOBILE_REGEX.test(formData.phone.trim())) {
      setError('Please provide a valid 10–15 digit Phone / WhatsApp number.');
      return;
    }
    if (!formData.companyName.trim()) {
      setError('Please provide your Company / Entity Name.');
      return;
    }

    if (service.code === 'SRV-02') {
      if (!PAN_REGEX.test(formData.panNumber.trim().toUpperCase())) {
        setError('Please enter a valid 10-character PAN (format: ABCDE1234F).');
        return;
      }
      if (formData.aadharNumber?.trim() && !AADHAAR_REGEX.test(formData.aadharNumber.replace(/\s+/g, ''))) {
        setError('Aadhaar must be exactly 12 digits.');
        return;
      }
      if (formData.filingNeeded.length === 0) {
        setError('Please select at least one statutory filing needed (TRC, Form 15CA/CB, or Form 10F).');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        companyName: formData.companyName.trim(),
        serviceCode: service.code,
        serviceName: service.name,
        servicePrice: `${service.price} ${service.priceSuffix || ''}`.trim(),
        // SRV-01
        monthlyCrossBorderIncome: service.code === 'SRV-01' ? formData.monthlyCrossBorderIncome : '',
        // SRV-02
        panNumber: service.code === 'SRV-02' ? formData.panNumber.trim().toUpperCase() : '',
        aadharNumber: service.code === 'SRV-02' ? formData.aadharNumber.replace(/\s+/g, '') : '',
        filingNeeded: service.code === 'SRV-02' ? formData.filingNeeded : [],
        remittanceAmount: service.code === 'SRV-02' ? formData.remittanceAmount.trim() : '',
        // SRV-03
        businessType: service.code === 'SRV-03' ? formData.businessType : '',
        preferredJurisdiction: service.code === 'SRV-03' ? formData.preferredJurisdiction : '',
        annualTurnover: service.code === 'SRV-03' ? formData.annualTurnover : '',
      };

      const res = await apiFetch('/api/onboarding/enquiry', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        trackEvent('service_enquiry_submitted', {
          service_code: service.code,
          service_name: service.name,
        });
        setIsSuccess(true);
        if (onSuccess) onSuccess(res.data);
      } else {
        setError(res.message || 'Failed to submit service enquiry. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Error submitting enquiry. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white/95 backdrop-blur-md rounded-3xl p-5 sm:p-7 max-w-xl w-full border border-emerald-200/90 shadow-2xl relative my-auto max-h-[92vh] flex flex-col justify-between"
          onClick={e => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100/80 transition-colors z-10"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          {/* SUCCESS SCREEN */}
          {isSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
                  Enquiry Received
                </span>
                <h3 className="text-2xl font-black text-gray-900 mt-2">
                  Thank you, {formData.name}!
                </h3>
                <p className="text-sm font-semibold text-emerald-800 mt-1">
                  Our team will contact you within 24 hours.
                </p>
                <p className="text-xs text-gray-500 mt-2 max-w-md mx-auto">
                  Your enquiry for <span className="font-bold text-gray-800">{service.name} ({service.code})</span> has been securely recorded. Our international tax advisor will reach out via WhatsApp / Email.
                </p>
              </div>

              {/* Confirmation Details Card */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-left text-xs space-y-1.5 max-w-md mx-auto text-gray-700">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Service Selected:</span>
                  <span className="font-bold text-gray-900">{service.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Package Fee:</span>
                  <span className="font-extrabold text-emerald-700">{service.price}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Contact:</span>
                  <span className="font-medium text-gray-900">{formData.phone} / {formData.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Company:</span>
                  <span className="font-bold text-gray-900">{formData.companyName}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-primary py-2.5 px-8 text-xs sm:text-sm font-bold shadow-md"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* ENQUIRY FORM */
            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-1">
              {/* Header */}
              <div className="pr-8">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[11px] font-black text-emerald-700 bg-emerald-100/90 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                    {service.code}
                  </span>
                  {service.badge && (
                    <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200">
                      {service.badge}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Enquire: {service.name}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Complete this form to request service onboarding and advisory consultation.
                </p>
              </div>

              {/* Error Notice */}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* COMMON FIELDS: Name, Email, Phone, Company */}
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Phone / WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        placeholder="Enter your phone number"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Company / Entity Name *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="Enter your company/entity name"
                        value={formData.companyName}
                        onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SERVICE SPECIFIC FIELDS */}

              {/* 1. SRV-01: Pro SaaS - Subscription */}
              {service.code === 'SRV-01' && (
                <div className="p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-200/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>SaaS Subscription Parameters</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Monthly Cross-Border Income *
                    </label>
                    <select
                      value={formData.monthlyCrossBorderIncome}
                      onChange={e => setFormData({ ...formData, monthlyCrossBorderIncome: e.target.value })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white font-semibold text-gray-800"
                    >
                      <option value="<10L">&lt; 10 Lakhs (&lt; ₹10L / mo)</option>
                      <option value="10-50L">10 - 50 Lakhs (₹10L - ₹50L / mo)</option>
                      <option value="50L+">50 Lakhs + (₹50L+ / mo)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* 2. SRV-02: Statutory Filing Kits */}
              {service.code === 'SRV-02' && (
                <div className="p-3.5 bg-teal-50/50 rounded-2xl border border-teal-200/80 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                    <FileText className="w-4 h-4 text-teal-600" />
                    <span>Statutory Filing Kit Specifications</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                        PAN Number *
                      </label>
                      <input
                        type="text"
                        placeholder="Enter PAN number"
                        maxLength={10}
                        value={formData.panNumber}
                        onChange={e => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white uppercase font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Remittance Amount *
                      </label>
                      <input
                        type="text"
                        placeholder="Enter remittance amount"
                        value={formData.remittanceAmount}
                        onChange={e => setFormData({ ...formData, remittanceAmount: e.target.value })}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Aadhaar Number (Optional · 12 Digits, AES-256 Encrypted)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="12-digit Aadhaar (encrypted before saving)"
                      value={formData.aadharNumber}
                      onChange={e => setFormData({ ...formData, aadharNumber: e.target.value.replace(/\D/g, '') })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Filing Needed (Select all that apply) *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['TRC', 'Form 15CA/CB', 'Form 10F'].map((item) => {
                        const checked = formData.filingNeeded.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => handleCheckboxToggle(item)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border ${
                              checked
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                              checked ? 'bg-white text-emerald-600 border-white' : 'border-gray-400'
                            }`}>
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span>{item}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. SRV-03: Turnkey HoldCo Setup */}
              {service.code === 'SRV-03' && (
                <div className="p-3.5 bg-purple-50/50 rounded-2xl border border-purple-200/80 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                    <Globe2 className="w-4 h-4 text-purple-600" />
                    <span>HoldCo Entity Structuring Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Business Type *
                      </label>
                      <select
                        value={formData.businessType}
                        onChange={e => setFormData({ ...formData, businessType: e.target.value })}
                        className="w-full px-2.5 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 bg-white font-semibold text-gray-800"
                      >
                        <option value="SaaS">SaaS</option>
                        <option value="Agency">Agency</option>
                        <option value="IT">IT</option>
                        <option value="Export / Trade">Export / Trade</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Jurisdiction *
                      </label>
                      <select
                        value={formData.preferredJurisdiction}
                        onChange={e => setFormData({ ...formData, preferredJurisdiction: e.target.value })}
                        className="w-full px-2.5 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 bg-white font-semibold text-gray-800"
                      >
                        <option value="Singapore">Singapore 🇸🇬</option>
                        <option value="Dubai">Dubai 🇦🇪</option>
                        <option value="US">US 🇺🇸</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Annual Turnover *
                      </label>
                      <select
                        value={formData.annualTurnover}
                        onChange={e => setFormData({ ...formData, annualTurnover: e.target.value })}
                        className="w-full px-2.5 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 bg-white font-semibold text-gray-800"
                      >
                        <option value="< ₹80 Lakhs">&lt; ₹80 Lakhs</option>
                        <option value="₹80 Lakhs - ₹4 Crore">₹80 Lakhs - ₹4 Crore</option>
                        <option value="₹4 Crore - ₹8 Crore">₹4 Crore - ₹8 Crore</option>
                        <option value="₹8 Crore+">₹8 Crore+</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* PRICE SUMMARY BOX */}
              <div className="p-3.5 bg-gradient-to-br from-emerald-50/80 to-teal-50/60 rounded-2xl border border-emerald-200 shadow-2xs">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 mb-1">
                  Price Summary
                </div>
                <div className="flex items-center justify-between">
                  <div className="font-bold text-gray-900 text-xs sm:text-sm">
                    {service.name} <span className="font-mono text-xs text-gray-500">({service.code})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg sm:text-xl font-black text-emerald-700">
                      {service.price}
                    </span>
                    {service.priceSuffix && (
                      <span className="text-[10px] font-semibold text-gray-500 block">
                        {service.priceSuffix}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-emerald-200/70 text-[11px] text-emerald-900 flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>+ 18% GST applicable as per statutory Indian tax norms.</span>
                </div>
              </div>

              {/* PAYMENT PLACEHOLDER BOX */}
              <div className="p-3.5 bg-emerald-50/90 border border-dashed border-emerald-300 rounded-2xl text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>Payment Coming Soon</span>
                </div>
                <p className="text-[11px] text-gray-600 leading-tight">
                  Our team will contact you for payment & custom invoice details.
                </p>
              </div>

              {/* SUBMIT BUTTON */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Enquiry...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Submit & Request Callback</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
