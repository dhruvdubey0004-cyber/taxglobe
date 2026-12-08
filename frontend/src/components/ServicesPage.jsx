import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles, Check, ArrowRight, ShieldCheck, Calculator,
  Zap, Award, Building2, FileText, CheckCircle2
} from 'lucide-react';
import ServiceEnquiryModal from './ServiceEnquiryModal';
import { apiFetch } from '../utils';

export const PRICING_SERVICES = [
  {
    code: 'SRV-01',
    name: 'Pro SaaS - Subscription',
    price: '₹4,999',
    priceSuffix: 'starting',
    badge: 'MOST POPULAR',
    popular: true,
    description: 'Complete cross-border tax intelligence engine for SaaS founders, digital exports & IT agencies.',
    features: [
      'DTAA Treaty Checker',
      'WHT Calculator',
      'Corridor Explorer',
      'Treaty Rules Access',
    ],
    ctaText: 'Start Subscription',
    actionTab: 'calculator',
    color: 'from-emerald-500 to-teal-600',
    btnClass: 'btn-primary shadow-emerald-500/25',
  },
  {
    code: 'SRV-02',
    name: 'Statutory Filing Kits',
    price: '₹25,000',
    priceSuffix: 'per filing kit',
    badge: null,
    popular: false,
    description: 'CA-certified statutory tax filing packages for zero-withholding remittance and RBI compliance.',
    features: [
      'TRC Assistance',
      'Form 15CA/CB',
      'Form 10F',
      'Compliance Documents',
    ],
    ctaText: 'Buy Filing Kit',
    actionTab: 'onboarding',
    color: 'from-teal-500 to-cyan-600',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md',
  },
  {
    code: 'SRV-03',
    name: 'Turnkey HoldCo Setup',
    price: '₹2,50,000',
    priceSuffix: 'all-inclusive setup',
    badge: 'PREMIUM',
    popular: false,
    premium: true,
    description: 'End-to-end offshore holding company incorporation and global multi-tier tax optimization.',
    features: [
      'Singapore / Dubai / US Company Formation',
      'Bank Account Opening',
      'Full Setup in 14 days',
      '1-Year Support',
    ],
    ctaText: 'Book Free Consultation',
    actionTab: 'simulator',
    color: 'from-purple-600 to-indigo-600',
    btnClass: 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold shadow-purple-500/25 shadow-lg',
  },
];

// Style lookup by service code (keeps UI consistent even with dynamic data)
const SRV_STYLES = {
  'SRV-01': {
    color: 'from-emerald-500 to-teal-600',
    btnClass: 'btn-primary shadow-emerald-500/25',
    badgeClass: 'bg-emerald-600',
    cardBorder: 'border-emerald-400',
  },
  'SRV-02': {
    color: 'from-teal-500 to-cyan-600',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md',
    badgeClass: 'bg-emerald-600',
    cardBorder: 'border-gray-200',
  },
  'SRV-03': {
    color: 'from-purple-600 to-indigo-600',
    btnClass: 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold shadow-purple-500/25 shadow-lg',
    badgeClass: 'bg-purple-600',
    cardBorder: 'border-purple-400',
  },
};

function getStyleForService(svc) {
  const known = SRV_STYLES[svc.code];
  if (known) return known;
  // fallback for custom services added via admin
  const isPremium = (svc.badgeColor === 'purple');
  return {
    color: isPremium ? 'from-purple-600 to-indigo-600' : 'from-emerald-500 to-teal-600',
    btnClass: isPremium
      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold shadow-lg'
      : 'btn-primary',
    badgeClass: isPremium ? 'bg-purple-600' : 'bg-emerald-600',
    cardBorder: isPremium ? 'border-purple-400' : 'border-emerald-400',
  };
}

export default function ServicesPage({ onNavigateTab, onOpenAuth }) {
  const [selectedService, setSelectedService] = useState(null);
  const [services, setServices] = useState(PRICING_SERVICES);
  const [loadingServices, setLoadingServices] = useState(true);

  // Fetch live services from admin API on mount
  useEffect(() => {
    async function fetchServices() {
      try {
        const res = await apiFetch('/api/public/services');
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setServices(res.data);
        }
      } catch {
        // Keep hardcoded fallback silently
      } finally {
        setLoadingServices(false);
      }
    }
    fetchServices();
  }, []);

  return (
    <div className="space-y-12 sm:space-y-16 pb-16 overflow-x-hidden max-w-full">
      {/* 1. HERO HEADER */}
      <section className="relative overflow-hidden pt-8 sm:pt-14 pb-4 sm:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto">
            {/* Mission Badge */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 bg-emerald-100/90 border border-emerald-300 text-emerald-800 text-xs font-bold px-4 py-1.5 rounded-full mb-5 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span>Transparent Cross-Border Plans</span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-3xl sm:text-5xl lg:text-6xl font-black text-gray-900 leading-tight tracking-tight mb-5"
            >
              Comprehensive{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500">
                Cross-Border Services
              </span>{' '}
              & Advisory
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-sm sm:text-lg text-gray-600 leading-relaxed mb-8 max-w-2xl mx-auto"
            >
              Transparent packages designed for international founders, SaaS enterprises, and global contractors to optimize withholding tax and offshore corporate structures.
            </motion.p>

            {/* Quick Metrics Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto">
              <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/80 shadow-xs text-center">
                <div className="text-lg sm:text-2xl font-black text-emerald-600">50%–100%</div>
                <div className="text-[11px] sm:text-xs font-semibold text-gray-700">WHT Saved Legally</div>
              </div>
              <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/80 shadow-xs text-center">
                <div className="text-lg sm:text-2xl font-black text-teal-600">85+ Treaties</div>
                <div className="text-[11px] sm:text-xs font-semibold text-gray-700">Active Corridors</div>
              </div>
              <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/80 shadow-xs text-center">
                <div className="text-lg sm:text-2xl font-black text-blue-600">0% Gains</div>
                <div className="text-[11px] sm:text-xs font-semibold text-gray-700">Offshore HoldCo</div>
              </div>
              <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/80 shadow-xs text-center">
                <div className="text-lg sm:text-2xl font-black text-purple-600">100% Compliant</div>
                <div className="text-[11px] sm:text-xs font-semibold text-gray-700">TRC & Form 10F</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THREE REAL PRICING SERVICE CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
          {services.map((srv, idx) => {
            const style = getStyleForService(srv);
            const isPopular = srv.popular || srv.badge === 'MOST POPULAR';
            const isPremium = srv.premium || (srv.badgeColor === 'purple' && srv.badge);
            return (
            <motion.div
              key={srv.code}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.12 }}
              className={`glass rounded-3xl p-6 sm:p-8 border shadow-xl flex flex-col justify-between relative transition-all duration-300 hover:shadow-2xl ${
                isPopular
                  ? 'border-2 border-emerald-500 bg-white/95 ring-4 ring-emerald-500/10'
                  : isPremium
                  ? 'border-2 border-purple-400/80 bg-white/95 ring-4 ring-purple-500/10'
                  : 'border-white/90 bg-white/80 hover:bg-white'
              }`}
            >
              {/* Top Badge (if any) */}
              {srv.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] sm:text-xs font-black uppercase tracking-wider px-3.5 py-1 rounded-full shadow-md text-white ${
                      isPopular
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/30'
                        : 'bg-gradient-to-r from-purple-600 to-indigo-600 shadow-purple-500/30'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 animate-pulse" />
                    {srv.badge}
                  </span>
                </div>
              )}

              {/* Card Header Content */}
              <div>
                {/* Service Code & Category */}
                <div className="flex items-center justify-between mb-3 pt-1">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg">
                    {srv.code}
                  </span>
                  <span className="text-[11px] font-bold text-gray-500">
                    TaxGlobe Direct
                  </span>
                </div>

                {/* Service Name */}
                <h3 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight mb-2">
                  {srv.name}
                </h3>

                {/* Short Description */}
                <p className="text-xs text-gray-500 leading-relaxed mb-6">
                  {srv.description}
                </p>

                {/* Big Bold Price */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/60 to-teal-50/40 border border-emerald-100/80 mb-6">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-0.5">
                    Investment
                  </div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                      {srv.price}
                    </span>
                    {srv.priceSuffix && (
                      <span className="text-xs font-semibold text-emerald-700">
                        {srv.priceSuffix}
                      </span>
                    )}
                  </div>
                </div>

                {/* Features List with Tick Marks */}
                <div className="space-y-3 mb-8">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
                    What's Included:
                  </div>
                  <ul className="space-y-2.5">
                    {srv.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 font-medium">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Bottom CTA Button */}
              <div className="pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedService(srv)}
                  className={`w-full py-3 sm:py-3.5 px-5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 ${style.btnClass}`}
                >
                  <span>{srv.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
            );
          })}
        </div>
      </section>

      {/* 3. BOTTOM CALL TO ACTION BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        <div className="glass rounded-3xl p-8 sm:p-12 border border-emerald-200/80 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent shadow-xl text-center relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
              Get Started In 2 Minutes
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900">
              Ready to Slash Your Cross-Border Tax Leakage?
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-xl mx-auto">
              Complete your entity onboarding setup to automatically map your business to active bilateral treaty corridors (US, UK, UAE, Singapore) and generate audit-proof relief files.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onNavigateTab('onboarding')}
                className="btn-primary text-xs sm:text-sm px-6 py-3 flex items-center justify-center gap-2 shadow-lg w-full sm:w-auto"
              >
                <Sparkles className="w-4 h-4" /> Start Onboarding Setup
              </button>
              <button
                onClick={() => onNavigateTab('calculator')}
                className="btn-secondary text-xs sm:text-sm px-6 py-3 flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <Calculator className="w-4 h-4 text-emerald-600" /> Calculate Treaty Savings
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SERVICE ENQUIRY MODAL */}
      <ServiceEnquiryModal
        service={selectedService}
        isOpen={Boolean(selectedService)}
        onClose={() => setSelectedService(null)}
      />
    </div>
  );
}
