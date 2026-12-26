import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Check, ArrowRight, ArrowLeft, Building2,
  Laptop, Briefcase, Globe, TrendingUp, ShieldCheck, CheckCircle2,
  Mail, Phone, KeyRound, Loader2, RefreshCw, Award, Shield,
  Zap, HelpCircle, FileCheck, ArrowDown, Users, AlertCircle,
  FileText, ExternalLink, ChevronRight, Lock, Upload, Play, Video
} from 'lucide-react';
import {
  apiFetch,
  PAN_REGEX,
  AADHAAR_REGEX,
  MOBILE_REGEX,
  GST_REGEX,
  uploadSecureDocument,
} from '../utils';

const BUSINESS_TYPES = [
  { id: 'SaaS', label: 'SaaS & Digital IP', icon: Laptop},
  { id: 'Agency', label: 'Agency & IT Services', icon: Building2},
  { id: 'Freelancer', label: 'Freelancer / Contractor', icon: Briefcase},
  { id: 'Export', label: 'Export & B2B Services', icon: Globe},
];

const BILLING_RANGES = [
  { id: '< ₹5 Lakhs', label: '< ₹5 Lakhs / mo', annual: 'Up to ₹60 Lakhs/yr', highlight: 'Standard bilateral DTAA relief' },
  { id: '₹5L - ₹20 Lakhs', label: '₹5L – ₹20 Lakhs / mo', annual: '₹60L to ₹2.4 Cr/yr', highlight: 'Saves ~₹2L–₹6L in WHT with TRC' },
  { id: '₹20L - ₹50 Lakhs', label: '₹20L – ₹50 Lakhs / mo', annual: '₹2.4 Cr to ₹6 Cr/yr', highlight: 'HoldCo structure highly recommended' },
  { id: '₹50 Lakhs+', label: '₹50 Lakhs+ / mo', annual: '₹6 Cr+ / yr', highlight: 'Enterprise Singapore / UAE DIFC structure' },
];

const COUNTRIES_LIST = [
  { name: 'India', flag: '🇮🇳' },
  { name: 'USA', flag: '🇺🇸' },
  { name: 'UK', flag: '🇬🇧' },
  { name: 'UAE', flag: '🇦🇪' },
  { name: 'Singapore', flag: '🇸🇬' },
  { name: 'Australia', flag: '🇦🇺' },
  { name: 'EU', flag: '🇪🇺' },
  { name: 'Others', flag: '🌐' },
];

const CLIENT_COUNTRIES = [
  { id: 'USA', label: 'USA', flag: '🇺🇸' },
  { id: 'UK', label: 'UK', flag: '🇬🇧' },
  { id: 'UAE', label: 'UAE', flag: '🇦🇪' },
  { id: 'Singapore', label: 'Singapore', flag: '🇸🇬' },
  { id: 'Australia', label: 'Australia', flag: '🇦🇺' },
  { id: 'EU', label: 'EU', flag: '🇪🇺' },
  { id: 'Others', label: 'Others', flag: '🌐' },
];

const FLOW_DIRECTIONS = [
  { id: 'I receive money from abroad', label: 'I receive money from abroad', desc: 'Inbound payments from foreign clients' },
  { id: 'I pay money abroad', label: 'I pay money abroad', desc: 'Outbound remittances to foreign vendors' },
  { id: 'Both', label: 'Both', desc: 'Inbound & outbound cross-border flows' },
];

const SERVICE_TYPES = [
  'Software / SaaS',
  'Agency Services',
  'Freelancing / Consulting',
  'Export of Goods',
  'Royalty / License',
  'Others',
];

const CURRENCIES = ['INR', 'EUR', 'GBP', 'AED', 'SGD', 'Others'];

const ANNUAL_VOLUMES = [
  { id: '< ₹10 Lakhs', label: '< ₹10 Lakhs', desc: 'Early stage / occasional' },
  { id: '₹10L - ₹50 Lakhs', label: '₹10L – ₹50 Lakhs', desc: 'Growing cross-border' },
  { id: '₹50L - ₹1 Crore', label: '₹50L – ₹1 Crore', desc: 'Scaling global revenue' },
  { id: '₹1 Crore+', label: '₹1 Crore+', desc: 'High-volume / HoldCo ready' },
];

const WALKTHROUGH_CHAPTERS = [
  { time: 0, label: '0:00 Overview' },
  { time: 24, label: '0:24 DTAA Calculator' },
  { time: 38, label: '0:38 HoldCo Simulator' },
  { time: 56, label: '0:56 Treaties & Corridors' },
  { time: 71, label: '1:11 Services & Pricing' },
  { time: 86, label: '1:26 Admin Controls' },
];

function computeLocalCorridors(residenceCountry, clientCountries, flowDirection) {
  const res = (residenceCountry || 'India').trim() || 'India';
  const clients = Array.isArray(clientCountries) && clientCountries.length > 0 ? clientCountries : ['USA'];
  const corridors = [];
  const dtaaSet = new Set();

  for (const client of clients) {
    if (flowDirection === 'Both') {
      corridors.push(`${res} -> ${client}`);
      corridors.push(`${client} -> ${res}`);
    } else {
      corridors.push(`${res} -> ${client}`);
    }
    dtaaSet.add(`${res}-${client} DTAA`);
  }

  return {
    mapped_corridors: [...new Set(corridors)],
    tracked_message: `For you, we will track: ${Array.from(dtaaSet).join(', ')}`,
  };
}

export default function OnboardingPage({ onNavigateTab, showToast, user }) {
  const formRef = useRef(null);
  const videoSectionRef = useRef(null);
  const videoPlayerRef = useRef(null);
  const [hasStartedVideo, setHasStartedVideo] = useState(false);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('taxglobe_onboarded_profile') || '{}');
      return {
        name: saved.name || user?.name || '',
        email: saved.email || user?.email || '',
        phone: saved.phone || '',
        role: saved.role || 'User',
        country: saved.country || 'India',
        businessType: saved.businessType || 'SaaS',
        monthlyBilling: saved.monthlyBilling || '₹5L - ₹20 Lakhs',
        residenceCountry: saved.residenceCountry || saved.country || 'India',
        clientCountries: Array.isArray(saved.clientCountries) ? saved.clientCountries : ['USA'],
        flowDirection: saved.flowDirection || 'I receive money from abroad',
        serviceType: saved.serviceType || 'Software / SaaS',
        primaryCurrency: saved.primaryCurrency && !String(saved.primaryCurrency).includes('USD') ? saved.primaryCurrency : 'INR',
        annualVolume: saved.annualVolume && !String(saved.annualVolume).includes('$') ? saved.annualVolume : '₹10L - ₹50 Lakhs',
        panNumber: '',
        aadharNumber: '',
        gstNumber: '',
        bankAccount: '',
      };
    } catch {
      return {
        name: user?.name || '',
        email: user?.email || '',
        phone: '',
        role: 'User',
        country: 'India',
        businessType: 'SaaS',
        monthlyBilling: '₹5L - ₹20 Lakhs',
        residenceCountry: 'India',
        clientCountries: ['USA'],
        flowDirection: 'I receive money from abroad',
        serviceType: 'Software / SaaS',
        primaryCurrency: 'INR',
        annualVolume: '₹10L - ₹50 Lakhs',
        panNumber: '',
        aadharNumber: '',
        gstNumber: '',
        bankAccount: '',
      };
    }
  });

  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(() => {
    return localStorage.getItem('taxglobe_onboarded') === 'true';
  });
  const [mappedCorridors, setMappedCorridors] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('taxglobe_mapped_corridors') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [trackedMessage, setTrackedMessage] = useState(() => {
    return localStorage.getItem('taxglobe_tracked_message') || '';
  });

  // OTP states
  const [otpSent, setOtpSent] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Encrypted KYC Document Upload (#11)
  const [docType, setDocType] = useState('PAN');
  const [docUploading, setDocUploading] = useState(false);
  const [docError, setDocError] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState([]);

  async function handleDocumentSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDocError('');
    if (!localStorage.getItem('taxglobe_token')) {
      setDocError('Sign in first using the top Sign In button to upload PDF/JPG KYC documents.');
      return;
    }
    setDocUploading(true);
    try {
      const res = await uploadSecureDocument(file, docType);
      const uploadedRecord = res?.data || res?.document;
      if (uploadedRecord) {
        setUploadedDocs(prev => [{ ...uploadedRecord, originalName: file.name }, ...prev]);
      }
      showToast?.('KYC document encrypted and uploaded securely!', 'success');
    } catch (err) {
      setDocError(err.message);
      showToast?.(err.message, 'error');
    } finally {
      setDocUploading(false);
    }
  }

  // Cooldown countdown
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setTimeout(() => setOtpCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  // Reset OTP if email changes
  useEffect(() => {
    if (otpSent && !otpVerified) {
      setOtpSent(false);
      setOtpValue('');
      setOtpError('');
    }
  }, [form.email]);

  const scrollToSetup = () => {
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToVideo = () => {
    if (videoSectionRef.current) {
      videoSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handlePlayVideoAt = (seconds = 0) => {
    const vid = videoPlayerRef.current;
    if (!vid) return;
    vid.currentTime = seconds;
    setHasStartedVideo(true);
    vid.play().catch(() => {});
  };

  // Send OTP
  async function handleSendOTP() {
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) {
      setOtpError('Please enter a valid email address');
      return;
    }
    setOtpLoading(true);
    setOtpError('');
    try {
      const res = await apiFetch('/api/otp/send', {
        method: 'POST',
        body: JSON.stringify({ email: form.email }),
      });
      if (res.success) {
        setOtpSent(true);
        setOtpCooldown(60);
        showToast?.(res.message || 'OTP sent to your email! Please check your inbox.', 'success');
      }
    } catch (err) {
      setOtpError(err.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  }

  // Verify OTP
  async function handleVerifyOTP() {
    if (!otpValue.trim() || otpValue.length !== 6) {
      setOtpError('Please enter the 6-digit OTP');
      return;
    }
    setOtpLoading(true);
    setOtpError('');
    try {
      const res = await apiFetch('/api/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, otp: otpValue }),
      });
      if (res.success) {
        setOtpVerified(true);
        setOtpError('');
        showToast?.('Email verified successfully! ✅', 'success');
      }
    } catch (err) {
      setOtpError(err.message || 'Invalid or expired OTP');
    } finally {
      setOtpLoading(false);
    }
  }

  // Toggle client country multi-select
  function toggleClientCountry(countryId) {
    setForm(f => {
      const exists = f.clientCountries.includes(countryId);
      const next = exists
        ? f.clientCountries.filter(c => c !== countryId)
        : [...f.clientCountries, countryId];
      return { ...f, clientCountries: next };
    });
  }

  // Submit onboarding
  async function handleSubmit(skipStep3 = false) {
    if (!form.name.trim()) {
      showToast?.('Please enter your name / company name', 'error');
      setStep(1);
      return;
    }
    if (!form.email.trim()) {
      showToast?.('Please enter your email', 'error');
      setStep(1);
      return;
    }
    if (!form.phone.trim() || !MOBILE_REGEX.test(form.phone.trim())) {
      showToast?.('Please enter a valid 10–15 digit mobile number', 'error');
      setStep(1);
      return;
    }
    if (form.panNumber?.trim() && !PAN_REGEX.test(form.panNumber.trim().toUpperCase())) {
      showToast?.('PAN must match format ABCDE1234F', 'error');
      return;
    }
    if (form.aadharNumber?.trim() && !AADHAAR_REGEX.test(form.aadharNumber.replace(/\s+/g, ''))) {
      showToast?.('Aadhaar number must be exactly 12 digits', 'error');
      return;
    }
    if (form.gstNumber?.trim() && !GST_REGEX.test(form.gstNumber.trim().toUpperCase())) {
      showToast?.('GSTIN must be a valid 15-character GST number', 'error');
      return;
    }
    if (!otpVerified) {
      showToast?.('Please verify your email with OTP first', 'error');
      setStep(1);
      return;
    }

    const finalResidence = (form.residenceCountry || 'India').trim() || 'India';
    let finalClients = form.clientCountries;

    if (!skipStep3 && (!Array.isArray(finalClients) || finalClients.length === 0)) {
      showToast?.('Please select at least 1 Client Country (or click Skip to use India -> USA)', 'error');
      return;
    }

    if (skipStep3 || !Array.isArray(finalClients) || finalClients.length === 0) {
      finalClients = ['USA'];
      setForm(f => ({ ...f, residenceCountry: finalResidence, clientCountries: ['USA'] }));
    }

    const payload = {
      ...form,
      residenceCountry: finalResidence,
      clientCountries: finalClients,
      country: finalResidence,
      emailVerified: otpVerified,
    };

    const localResult = computeLocalCorridors(finalResidence, finalClients, form.flowDirection);

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/onboarding', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const finalCorridors = res.mapped_corridors || localResult.mapped_corridors;
      const finalTrackedMsg = res.tracked_message || localResult.tracked_message;

      setMappedCorridors(finalCorridors);
      setTrackedMessage(finalTrackedMsg);
      localStorage.setItem('taxglobe_mapped_corridors', JSON.stringify(finalCorridors));
      localStorage.setItem('taxglobe_tracked_message', finalTrackedMsg);

      if (res.success || res.data) {
        setCompleted(true);
        localStorage.setItem('taxglobe_onboarded', 'true');
        localStorage.setItem('taxglobe_onboarded_profile', JSON.stringify({ ...payload, mapped_corridors: finalCorridors }));
        showToast?.(finalTrackedMsg, 'success');
      }
    } catch (err) {
      setMappedCorridors(localResult.mapped_corridors);
      setTrackedMessage(localResult.tracked_message);
      localStorage.setItem('taxglobe_mapped_corridors', JSON.stringify(localResult.mapped_corridors));
      localStorage.setItem('taxglobe_tracked_message', localResult.tracked_message);
      localStorage.setItem('taxglobe_onboarded_profile', JSON.stringify({ ...payload, mapped_corridors: localResult.mapped_corridors }));
      showToast?.(`Submission notice: ${err.message}`, 'error');
      setCompleted(true);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setCompleted(false);
    setStep(1);
    setOtpVerified(false);
    setOtpSent(false);
    setOtpValue('');
  }

  return (
    <div className="space-y-10 sm:space-y-16 pb-12 overflow-x-hidden max-w-full">

      {/* ========================================================================= */}
      {/* 1. HERO INTRO SECTION: KYA HAI, KYO HAI, KIS LIYE HAI                     */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden pt-6 sm:pt-14 pb-4 sm:pb-8">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="text-center max-w-3xl mx-auto">
            {/* Mission Badge */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-emerald-100/90 border border-emerald-300 text-emerald-800 text-[11px] sm:text-xs font-bold px-3 sm:px-4 py-1.5 rounded-full mb-4 sm:mb-6 shadow-xs max-w-full text-center leading-tight"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse shrink-0" />
              <span>Double Tax Avoidance (DTAA) & Structuring</span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-2xl xs:text-3xl sm:text-5xl lg:text-6xl font-black text-gray-900 leading-tight tracking-tight mb-4 sm:mb-6 break-words"
            >
              Stop Losing{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 inline-block">
                20% to 30%
              </span>{' '}
              of Your Global Revenue to Withholding Tax
            </motion.h1>

            {/* Core Explanation: Kya Hai & Kis Liye Hai */}
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xs sm:text-base lg:text-lg text-gray-600 leading-relaxed mb-6 sm:mb-8 max-w-2xl mx-auto px-1"
            >
              <strong>TaxGlobe</strong> is India’s first comprehensive cross-border tax optimization and bilateral treaty engine.
              We legally slash foreign client withholding tax (WHT) from <strong>30% down to 0%–10%</strong> and model offshore
              holding structures (Singapore, Dubai DIFC, Delaware, UK) for SaaS founders, IT agencies, and global contractors.
            </motion.p>

            {/* Action buttons */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto px-2"
            >
              <button
                onClick={scrollToSetup}
                className="btn-primary text-xs sm:text-base px-6 sm:px-7 py-3 sm:py-3.5 flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/25 w-full sm:w-auto"
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" /> Start Onboarding Setup
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </button>
              <button
                onClick={() => onNavigateTab('calculator')}
                className="btn-secondary text-xs sm:text-base px-5 sm:px-6 py-3 sm:py-3.5 flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" /> Open DTAA Calculator
              </button>
              <button
                type="button"
                onClick={scrollToVideo}
                className="btn-secondary text-xs sm:text-base px-5 sm:px-6 py-3 sm:py-3.5 flex items-center justify-center gap-2 w-full sm:w-auto border-emerald-200 hover:border-emerald-400"
              >
                <Play className="w-4 h-4 text-emerald-600 fill-emerald-600" /> Watch Walkthrough
              </button>
            </motion.div>
          </div>

          {/* 4 Core Value Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8 sm:mt-16">
            <div className="glass p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="text-xl sm:text-3xl font-black text-emerald-600 mb-0.5 sm:mb-1">50%–100%</div>
              <div className="text-xs sm:text-sm font-bold text-gray-800">Average WHT Saved</div>
              <p className="text-[10px] sm:text-[11px] text-gray-500 mt-0.5 sm:mt-1 hidden xs:block">Section 90 treaty relief</p>
            </div>

            <div className="glass p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                <Globe className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="text-xl sm:text-3xl font-black text-teal-600 mb-0.5 sm:mb-1">85+ Treaties</div>
              <div className="text-xs sm:text-sm font-bold text-gray-800">Active Corridors</div>
              <p className="text-[10px] sm:text-[11px] text-gray-500 mt-0.5 sm:mt-1 hidden xs:block">India–US, SG, UAE, UK</p>
            </div>

            <div className="glass p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                <Building2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="text-xl sm:text-3xl font-black text-blue-600 mb-0.5 sm:mb-1">0% Gains</div>
              <div className="text-xs sm:text-sm font-bold text-gray-800">Singapore / UAE</div>
              <p className="text-[10px] sm:text-[11px] text-gray-500 mt-0.5 sm:mt-1 hidden xs:block">Zero capital gains on HoldCo</p>
            </div>

            <div className="glass p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                <FileCheck className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="text-xl sm:text-3xl font-black text-purple-600 mb-0.5 sm:mb-1">Audit-Ready</div>
              <div className="text-xs sm:text-sm font-bold text-gray-800">TRC & Form 10F</div>
              <p className="text-[10px] sm:text-[11px] text-gray-500 mt-0.5 sm:mt-1 hidden xs:block">100% compliant documentation</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 1.5 PLATFORM WALKTHROUGH VIDEO SHOWCASE                                   */}
      {/* ========================================================================= */}
      <section ref={videoSectionRef} className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="glass rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-white/80 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <Video className="w-3.5 h-3.5 text-emerald-600" /> Platform Walkthrough · 2:00
              </span>
              <h2 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-2">
                See TaxGlobe in Action
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Explore the DTAA Calculator, HoldCo Simulator, Bilateral Treaty Registry, and Admin Dashboard in a concise narrated tour.
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToSetup}
              className="btn-secondary text-xs py-2 px-4 self-start sm:self-auto flex items-center gap-1.5 shrink-0"
            >
              Skip to Onboarding <ArrowDown className="w-3.5 h-3.5 text-emerald-600" />
            </button>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-emerald-200/80 shadow-2xl bg-[#0F243E] aspect-video">
            <video
              ref={videoPlayerRef}
              src="https://res.cloudinary.com/ktoyosmm/video/upload/v1797422360/WhatsApp_Video_2026-12-15_at_7.30.40_PM.mp4#t=0.2"
              controls
              playsInline
              preload="metadata"
              onPlay={() => setHasStartedVideo(true)}
              className="w-full h-full object-contain"
            >
              Your browser does not support HTML5 video playback.
            </video>

            {!hasStartedVideo && (
              <div
                onClick={() => handlePlayVideoAt(0)}
                className="absolute inset-0 bg-gradient-to-t from-gray-950/60 via-gray-900/15 to-transparent flex items-center justify-center cursor-pointer group"
                role="button"
                tabIndex={0}
                aria-label="Play TaxGlobe Platform Walkthrough"
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePlayVideoAt(0);
                  }
                }}
              >
                
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mr-1">
              Jump to:
            </span>
            {WALKTHROUGH_CHAPTERS.map(ch => (
              <button
                key={ch.label}
                type="button"
                onClick={() => handlePlayVideoAt(ch.time)}
                className="px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold bg-white/80 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 border border-gray-200 hover:border-emerald-300 transition-colors"
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. THE PROBLEM (KYO HAI - WHY IT EXISTS)                                   */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="glass rounded-2xl sm:rounded-3xl p-5 sm:p-12 border border-white/80 shadow-xl">
          <div className="max-w-2xl mx-auto text-center mb-6 sm:mb-10">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-red-600 bg-red-50 border border-red-200 px-3 py-1 rounded-full">
              The Cross-Border Dilemma
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-2 sm:mt-3">
              Why Indian Businesses Lose Lakhs Every Quarter
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">
              When foreign clients pay an Indian entity, international tax rules trigger automatic withholding deductions.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-white/70 border border-red-100 shadow-sm space-y-2 sm:space-y-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900">20% to 30% Double Tax Leakage</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Without a documented bilateral DTAA claim, US clients automatically withhold 30% under IRS regulations, and European/Asian firms withhold 20% on software IP and fees.
              </p>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-white/70 border border-amber-100 shadow-sm space-y-2 sm:space-y-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900">Complex TRC & Form 10F Filing</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Claiming bilateral exemptions requires Tax Residency Certificates, non-PE declarations, and Form 10F. Traditional CAs charge hefty fees with long delays.
              </p>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-white/70 border border-blue-100 shadow-sm space-y-2 sm:space-y-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900">Unoptimized Domestic Entity</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Operating purely out of an Indian entity means paying up to 25%–35% corporate tax and missing out on zero-capital-gains corridors like Singapore or Dubai DIFC.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. WHAT TAXGLOBE OFFERS (KIS LIYE HAI & KYA FEATURES HAIN)                 */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Complete Suite
          </span>
          <h2 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-2 sm:mt-3">
            What TaxGlobe Provides in One Integrated Engine
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">
            Everything you need to legally structure global revenues, calculate tax relief, and maintain audit readiness.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Feature 1 */}
          <div
            onClick={() => onNavigateTab('calculator')}
            className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500 text-white flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-1">DTAA Calculator</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Compute legal withholding tax exemptions across royalties, FTS, dividends, and interest with live DTAA rates.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-emerald-600 group-hover:translate-x-1 transition-transform">
              Explore Calculator <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Feature 2 */}
          <div
            onClick={() => onNavigateTab('simulator')}
            className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-teal-500 text-white flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform">
                <Building2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-1">HoldCo Simulator</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Compare multi-tier HoldCo structures (Singapore HoldCo + India OpCo, Dubai DIFC, Delaware) for 0% capital gains.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-teal-600 group-hover:translate-x-1 transition-transform">
              Simulate Structures <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Feature 3 */}
          <div
            onClick={() => onNavigateTab('treaties')}
            className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-500 text-white flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform">
                <Globe className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-1">Treaty Rules Registry</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Searchable repository of 85+ bilateral tax treaties, official articles, beneficial ownership, and protocol amendments.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
              View Treaty Rules <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Feature 4 */}
          <div
            onClick={() => onNavigateTab('corridors')}
            className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-purple-500 text-white flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform">
                <Zap className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-1">Corridor Flow Maps</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Interactive cross-border visualization illustrating money flow, effective tax rates, and bilateral tax treaty credits.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-purple-600 group-hover:translate-x-1 transition-transform">
              View Corridors <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. BEFORE VS AFTER TAXGLOBE (COMPARISON)                                  */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="glass rounded-2xl sm:rounded-3xl p-5 sm:p-10 border border-white/80 shadow-xl overflow-hidden">
          <div className="text-center max-w-xl mx-auto mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-3xl font-extrabold text-gray-900">
              The Real Difference in Your Bank Account
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Here is how a ₹1 Crore / year international software or service billing compares:
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
            {/* Without TaxGlobe */}
            <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-red-50/50 border border-red-200/80 space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-black uppercase text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full">
                  Without TaxGlobe
                </span>
                <span className="text-xs text-red-600 font-semibold">Standard WHT</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-red-700">₹25,00,000</div>
              <p className="text-xs text-red-900/80 leading-relaxed">
                Withheld at 25% by default across foreign clients. Lost capital, painful FTC refunds, and manual paperwork.
              </p>
              <ul className="text-xs text-red-800 space-y-1.5 sm:space-y-2 pt-2 border-t border-red-200/60">
                <li className="flex items-center gap-2">❌ 20%–30% cash flow blocked at source</li>
                <li className="flex items-center gap-2">❌ Risk of international compliance audit</li>
                <li className="flex items-center gap-2">❌ No offshore HoldCo equity protection</li>
              </ul>
            </div>

            {/* With TaxGlobe */}
            <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-emerald-50/60 border border-emerald-300 shadow-md space-y-3 sm:space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-black uppercase text-emerald-800 bg-emerald-200/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> With TaxGlobe
                </span>
                <span className="text-xs text-emerald-700 font-bold">DTAA Optimized</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700">₹0 – ₹10,00,000</div>
              <p className="text-xs text-emerald-900/80 leading-relaxed">
                Reduced to 0%–10% legally under Section 90 bilateral treaties. You pocket <strong>₹15,00,000+ extra cash</strong> every year.
              </p>
              <ul className="text-xs text-emerald-900 space-y-1.5 sm:space-y-2 pt-2 border-t border-emerald-200">
                <li className="flex items-center gap-2">✅ Valid TRC & Form 10F treaty relief</li>
                <li className="flex items-center gap-2">✅ Verified bilateral Section 90 exemptions</li>
                <li className="flex items-center gap-2">✅ 0% capital gains HoldCo structure path</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. HOW IT WORKS IN 3 SIMPLE STEPS                                         */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="text-center max-w-xl mx-auto mb-6 sm:mb-10">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Simple 3-Step Process
          </span>
          <h2 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-2 sm:mt-3">
            How to Claim Your Tax Relief
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
          <div className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center space-y-2 sm:space-y-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500 text-white font-black text-base sm:text-lg flex items-center justify-center mx-auto shadow-md">
              1
            </div>
            <h3 className="font-bold text-sm sm:text-base text-gray-900">Complete Onboarding Below</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Fill in your legal name, business model, and verify your email with OTP. It takes less than 2 minutes.
            </p>
          </div>

          <div className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center space-y-2 sm:space-y-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-teal-500 text-white font-black text-base sm:text-lg flex items-center justify-center mx-auto shadow-md">
              2
            </div>
            <h3 className="font-bold text-sm sm:text-base text-gray-900">Automated Treaty Matching</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Our bilateral engine matches your entity against India’s active DTAA corridors (US, Singapore, UAE, UK).
            </p>
          </div>

          <div className="glass p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/80 shadow-sm text-center space-y-2 sm:space-y-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-500 text-white font-black text-base sm:text-lg flex items-center justify-center mx-auto shadow-md">
              3
            </div>
            <h3 className="font-bold text-sm sm:text-base text-gray-900">Claim Savings & Structure</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Receive your personalized tax savings report, Form 10F documentation checklist, and HoldCo recommendations.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. LEAD SETUP FORM (FOOTER SE THEEK PEHLE)                                */}
      {/* ========================================================================= */}
      <section ref={formRef} id="onboarding-setup" className="max-w-6xl mx-auto px-3 sm:px-6 pt-2 sm:pt-4">
        {/* Section title */}
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-emerald-100/90 border border-emerald-300 text-emerald-800 text-[11px] sm:text-xs font-bold px-3 sm:px-4 py-1.5 rounded-full mb-2 sm:mb-3 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Start Your Assessment Now
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Claim Your Entity Tax Optimization Setup
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 mt-1.5 sm:mt-2">
            Enter your details, verify your business email with OTP, and get instant access to bilateral treaty savings.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Main Form Box */}
          <div className="lg:col-span-8">
            <div className="glass rounded-2xl sm:rounded-3xl p-4 sm:p-10 border border-white/80 shadow-2xl relative overflow-hidden">
              {!completed ? (
                <>
                  {/* Step header */}
                  <div className="mb-6 sm:mb-8">
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 border border-emerald-300 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full">
                          Step {step} of 3
                        </span>
                        <span className="text-[10px] sm:text-xs text-gray-400 font-medium">Verified Onboarding</span>
                      </div>
                      <span className="text-[10px] sm:text-xs font-semibold text-gray-500">
                        {step === 1 && 'Entity (OTP)'}
                        {step === 2 && 'Category'}
                        {step === 3 && 'Cross-Border Details'}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-2xl font-extrabold text-gray-900 leading-snug">
                      {step === 1 && 'Step 1: Contact Details & Email OTP Verification'}
                      {step === 2 && 'Step 2: What is your primary business model?'}
                      {step === 3 && 'Step 3: Cross-Border Business Details'}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      {step === 1 && 'Bina OTP verify kiye aage nahi badh sakte. Details are encrypted.'}
                      {step === 2 && 'Different business models qualify for specific DTAA exemptions (Royalties vs FTS vs Services).'}
                      {step === 3 && 'Map your residence and client countries so we can track your relevant DTAA tax treaty corridors.'}
                    </p>

                    {/* Progress bar */}
                    <div className="w-full bg-gray-100 h-1.5 sm:h-2 rounded-full mt-3 sm:mt-4 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
                        style={{ width: `${(step / 3) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* STEP 1: Name, Email, OTP, Phone, Country */}
                  {step === 1 && (
                    <div className="space-y-4 sm:space-y-5">
                      {/* Name */}
                      <div>
                        <label className="label-sm">Legal Entity / Founder Name *</label>
                        <input
                          type="text"
                          className="input-field py-2.5 sm:py-3 text-sm sm:text-base"
                          placeholder="Enter full name or entity name"
                          value={form.name}
                          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        />
                      </div>

                      {/* Email + Send OTP */}
                      <div>
                        <label className="label-sm flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-gray-500" /> Business Email Address *
                          {otpVerified && (
                            <span className="ml-auto text-[10px] sm:text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Verified
                            </span>
                          )}
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="email"
                            className={`input-field py-2.5 sm:py-3 text-sm sm:text-base flex-1 ${otpVerified ? 'bg-emerald-50/50 border-emerald-200' : ''}`}
                            placeholder="Enter email address"
                            value={form.email}
                            onChange={e => {
                              setForm(f => ({ ...f, email: e.target.value }));
                              if (otpVerified) {
                                setOtpVerified(false);
                                setOtpSent(false);
                                setOtpValue('');
                              }
                            }}
                            disabled={otpVerified}
                          />
                          {!otpVerified && (
                            <button
                              type="button"
                              onClick={handleSendOTP}
                              disabled={otpLoading || !form.email.trim() || otpCooldown > 0}
                              className="btn-primary text-xs px-4 py-2.5 sm:py-2.5 whitespace-nowrap flex items-center justify-center gap-1.5 disabled:opacity-40 w-full sm:w-auto"
                            >
                              {otpLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <KeyRound className="w-3.5 h-3.5" />
                              )}
                              {otpCooldown > 0 ? `Resend (${otpCooldown}s)` : otpSent ? 'Resend OTP' : 'Send OTP'}
                            </button>
                          )}
                        </div>
                        {otpError && !otpSent && (
                          <p className="text-xs text-red-600 font-medium mt-1.5">{otpError}</p>
                        )}
                      </div>

                      {/* OTP Input — only shows after OTP sent */}
                      {otpSent && !otpVerified && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="space-y-2 bg-emerald-50/50 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-emerald-100"
                        >
                          <label className="label-sm flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5 text-emerald-600" /> Enter 6-Digit OTP Sent to Email
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              className="input-field py-2.5 sm:py-3 text-base text-center tracking-[0.5em] font-bold flex-1 bg-white"
                              placeholder="● ● ● ● ● ●"
                              value={otpValue}
                              onChange={e => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                                setOtpValue(val);
                                setOtpError('');
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleVerifyOTP}
                              disabled={otpLoading || otpValue.length !== 6}
                              className="btn-primary text-xs px-5 py-2.5 whitespace-nowrap flex items-center justify-center gap-1.5 disabled:opacity-40 w-full sm:w-auto"
                            >
                              {otpLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                              Verify
                            </button>
                          </div>
                          {otpError && (
                            <p className="text-xs text-red-500 font-medium">{otpError}</p>
                          )}
                          <p className="text-[11px] text-gray-500">
                            OTP valid for 5 minutes. Check inbox and spam folder.
                          </p>
                        </motion.div>
                      )}

                      {/* Phone */}
                      <div>
                        <label className="label-sm flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-gray-500" /> Phone Number *
                        </label>
                        <input
                          type="tel"
                          className="input-field py-2.5 sm:py-3 text-sm sm:text-base"
                          placeholder="Enter phone number"
                          value={form.phone}
                          onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                        />
                      </div>

                      {/* Role Selection */}
                      <div>
                        <label className="label-sm flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-gray-500" /> Your Role *
                        </label>
                        <select
                          className="input-field py-2.5 sm:py-3 text-sm"
                          value={form.role}
                          onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                        >
                          <option value="Founder">🏢 Founder</option>
                          <option value="CA">📋 CA (Chartered Accountant)</option>
                          <option value="User">👤 User</option>
                        </select>
                      </div>

                      {/* Jurisdiction */}
                      <div>
                        <label className="label-sm">Primary Base Jurisdiction</label>
                        <select
                          className="input-field py-2.5 sm:py-3 text-sm"
                          value={form.country}
                          onChange={e => setForm(f => ({ ...f, country: e.target.value }))}
                        >
                          {COUNTRIES_LIST.map(c => (
                            <option key={c.name} value={c.name}>
                              {c.flag} {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3 mt-3 sm:mt-4">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <p className="text-xs text-emerald-900 leading-relaxed">
                          OTP verification ensures valid entity mapping under Section 90 provisions and applicable bilateral treaties with the US, Singapore, UAE, and UK.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Business Type */}
                  {step === 2 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {BUSINESS_TYPES.map(b => {
                        const Icon = b.icon;
                        const isSelected = form.businessType === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setForm(f => ({ ...f, businessType: b.id }))}
                            className={`p-4 sm:p-5 rounded-2xl text-left border transition-all flex flex-col justify-between ${
                              isSelected
                                ? 'bg-emerald-50/80 border-emerald-500 shadow-md ring-2 ring-emerald-300'
                                : 'bg-white/70 border-gray-200 hover:border-gray-300 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2 sm:mb-3">
                              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center ${
                                isSelected ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-600'
                              }`}>
                                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                              </div>
                              {isSelected && <Check className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />}
                            </div>
                            <div>
                              <div className="font-bold text-sm sm:text-base text-gray-900">{b.label}</div>
                              <div className="text-xs text-gray-500 mt-1 leading-relaxed">{b.desc}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP 3: Cross-Border Business Details */}
                  {step === 3 && (
                    <div className="space-y-5">
                      {/* 1. Country of Residence / Business Registration */}
                      <div>
                        <label className="label-sm flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-emerald-600" /> Country of Residence / Business Registration *
                        </label>
                        <select
                          className="input-field py-2.5 sm:py-3 text-sm"
                          value={form.residenceCountry}
                          onChange={e => setForm(f => ({ ...f, residenceCountry: e.target.value, country: e.target.value }))}
                        >
                          {COUNTRIES_LIST.map(c => (
                            <option key={c.name} value={c.name}>
                              {c.flag} {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 2. Where are your clients / payers located? (Multi-select) */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="label-sm mb-0">Where are your clients / payers located? *</label>
                          <span className="text-[11px] text-gray-500">Multi-select ({form.clientCountries.length} selected)</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {CLIENT_COUNTRIES.map(c => {
                            const selected = form.clientCountries.includes(c.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => toggleClientCountry(c.id)}
                                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                                  selected
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs ring-1 ring-emerald-300'
                                    : 'bg-white/70 border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-white'
                                }`}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span>{c.flag}</span>
                                  <span>{c.label}</span>
                                </span>
                                {selected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                        {form.clientCountries.length === 0 && (
                          <p className="text-[11px] text-amber-600 mt-1.5">
                            Select at least 1 client country, or click Skip to use default corridor (India → USA).
                          </p>
                        )}
                      </div>

                      {/* 3. Direction of Flow */}
                      <div>
                        <label className="label-sm">Direction of Flow</label>
                        <div className="grid sm:grid-cols-3 gap-2.5">
                          {FLOW_DIRECTIONS.map(flow => {
                            const selected = form.flowDirection === flow.id;
                            return (
                              <button
                                key={flow.id}
                                type="button"
                                onClick={() => setForm(f => ({ ...f, flowDirection: flow.id }))}
                                className={`p-3 rounded-xl border text-left transition-all ${
                                  selected
                                    ? 'bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-300 shadow-xs'
                                    : 'bg-white/70 border-gray-200 hover:border-gray-300 hover:bg-white'
                                }`}
                              >
                                <div className="text-xs font-bold text-gray-900 flex items-center justify-between gap-1">
                                  <span>{flow.label}</span>
                                  {selected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                                </div>
                                <div className="text-[10px] text-gray-500 mt-0.5">{flow.desc}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 4. Type of Service / Payment & 5. Primary Currency */}
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="label-sm">Type of Service / Payment</label>
                          <select
                            className="input-field py-2.5 text-sm"
                            value={form.serviceType}
                            onChange={e => setForm(f => ({ ...f, serviceType: e.target.value, businessType: e.target.value }))}
                          >
                            {SERVICE_TYPES.map(st => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="label-sm">Primary Currency of Transactions</label>
                          <div className="flex flex-wrap gap-1.5">
                            {CURRENCIES.map(curr => {
                              const selected = form.primaryCurrency === curr;
                              return (
                                <button
                                  key={curr}
                                  type="button"
                                  onClick={() => setForm(f => ({ ...f, primaryCurrency: curr }))}
                                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                                    selected
                                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                                      : 'bg-white/70 border-gray-200 text-gray-700 hover:border-gray-300'
                                  }`}
                                >
                                  {curr}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* 6. Approx Annual Cross-Border Volume */}
                      <div>
                        <label className="label-sm">Approx Annual Cross-Border Volume</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {ANNUAL_VOLUMES.map(vol => {
                            const selected = form.annualVolume === vol.id;
                            return (
                              <button
                                key={vol.id}
                                type="button"
                                onClick={() => setForm(f => ({ ...f, annualVolume: vol.id, monthlyBilling: vol.id }))}
                                className={`p-3 rounded-xl border text-left transition-all ${
                                  selected
                                    ? 'bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-300 shadow-xs'
                                    : 'bg-white/70 border-gray-200 hover:border-gray-300 hover:bg-white'
                                }`}
                              >
                                <div className="text-xs font-extrabold text-gray-900">{vol.label}</div>
                                <div className="text-[10px] text-gray-500 mt-0.5">{vol.desc}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Optional Encrypted KYC & Secure File Upload (#10, #11, #12) */}
                      <div className="bg-white/80 border border-gray-200 rounded-2xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-emerald-600" />
                            Optional Tax KYC &amp; Document Vault (AES-256-GCM Encrypted)
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            PDF / JPG Only · Max 5MB
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">PAN (Optional · 10 Characters)</label>
                            <input
                              type="text"
                              maxLength={10}
                              placeholder="Enter PAN number"
                              value={form.panNumber || ''}
                              onChange={e => setForm(f => ({ ...f, panNumber: e.target.value.toUpperCase() }))}
                              className="input-field py-2 text-xs font-mono uppercase"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">Aadhaar (Optional · 12 Digits)</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={12}
                              placeholder="12-digit Aadhaar"
                              value={form.aadharNumber || ''}
                              onChange={e => setForm(f => ({ ...f, aadharNumber: e.target.value.replace(/\D/g, '') }))}
                              className="input-field py-2 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">GSTIN (Optional · 15 Chars)</label>
                            <input
                              type="text"
                              maxLength={15}
                              placeholder="Enter 15-character GSTIN"
                              value={form.gstNumber || ''}
                              onChange={e => setForm(f => ({ ...f, gstNumber: e.target.value.toUpperCase() }))}
                              className="input-field py-2 text-xs font-mono uppercase"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">Bank Account / IFSC Ref (Encrypted)</label>
                            <input
                              type="text"
                              maxLength={34}
                              placeholder="Account ref (AES-256 encrypted)"
                              value={form.bankAccount || ''}
                              onChange={e => setForm(f => ({ ...f, bankAccount: e.target.value }))}
                              className="input-field py-2 text-xs font-mono"
                            />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
                          <select
                            value={docType}
                            onChange={e => setDocType(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700"
                          >
                            <option value="PAN">PAN Card</option>
                            <option value="Aadhaar">Aadhaar Card</option>
                            <option value="GST">GST Certificate</option>
                            <option value="TRC">TRC Document</option>
                            <option value="Form10F">Form 10F</option>
                            <option value="BankProof">Bank / Invoice Proof</option>
                          </select>
                          <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-800 text-xs font-bold transition-colors">
                            {docUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                            <span>{docUploading ? 'Scanning & Uploading...' : 'Upload PDF or JPG (Blocks .exe/.php)'}</span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg"
                              onChange={handleDocumentSelect}
                              disabled={docUploading}
                              className="hidden"
                            />
                          </label>
                        </div>
                        {docError && (
                          <div className="text-[11px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                            {docError}
                          </div>
                        )}
                        {uploadedDocs.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {uploadedDocs.map(d => (
                              <span key={d._id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> {d.docType}: {d.originalName} ({d.status})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Live Corridor Preview */}
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-2">
                        <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Live DTAA Corridor Mapping Preview
                        </div>
                        <p className="text-xs font-semibold text-emerald-950">
                          {computeLocalCorridors(form.residenceCountry, form.clientCountries, form.flowDirection).tracked_message}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {computeLocalCorridors(form.residenceCountry, form.clientCountries, form.flowDirection).mapped_corridors.map(cor => (
                            <span
                              key={cor}
                              className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-emerald-200 text-emerald-700"
                            >
                              {cor}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Navigation Buttons */}
                  <div className="flex items-center justify-between pt-5 sm:pt-6 mt-6 sm:mt-8 border-t border-gray-100">
                    {step > 1 ? (
                      <button
                        type="button"
                        onClick={() => setStep(s => s - 1)}
                        className="btn-secondary text-xs sm:text-sm py-2 px-4 sm:py-2.5 sm:px-5 flex items-center gap-1.5"
                      >
                        <ArrowLeft className="w-4 h-4" /> Back
                      </button>
                    ) : (
                      <div />
                    )}

                    {step < 3 ? (
                      <button
                        type="button"
                        disabled={step === 1 && (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !otpVerified)}
                        onClick={() => setStep(s => s + 1)}
                        className="btn-primary text-xs sm:text-sm py-2 px-5 sm:py-2.5 sm:px-6 flex items-center gap-2 disabled:opacity-40"
                      >
                        Continue <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSubmit(true)}
                          className="btn-secondary text-xs sm:text-sm py-2.5 px-4 flex items-center gap-1.5"
                          title="Skip and use default India -> USA corridor"
                        >
                          Skip (India → USA)
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSubmit(false)}
                          className="btn-primary text-xs sm:text-sm py-2.5 px-6 sm:py-3 sm:px-8 flex items-center gap-2 shadow-lg"
                        >
                          {submitting ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" /> Save Onboarding
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* COMPLETED ASSESSMENT VIEW */
                <div className="text-center py-4 sm:py-6">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-3xl flex items-center justify-center mx-auto mb-3 sm:mb-4 text-white shadow-xl shadow-emerald-500/20">
                    <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10" />
                  </div>

                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 border border-emerald-300 px-3 py-0.5 sm:py-1 rounded-full">
                    Profile Active & Optimized
                  </span>

                  <h3 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-3 sm:mt-4 mb-2">
                    Welcome to TaxGlobe, {form.name}!
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 max-w-lg mx-auto mb-5 sm:mb-6 leading-relaxed">
                    Your cross-border profile for <strong>{form.serviceType || form.businessType}</strong> in <strong>{form.residenceCountry || form.country}</strong> ({form.primaryCurrency || 'INR'}, <strong>{form.annualVolume || form.monthlyBilling}</strong>) has been saved and mapped to our DTAA optimization engine.
                  </p>

                  {/* Tracked Corridors Card */}
                  <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl sm:rounded-3xl p-4 sm:p-7 mb-6 sm:mb-8 text-left space-y-3 shadow-inner">
                    <div className="text-[11px] sm:text-xs font-bold text-emerald-800 uppercase tracking-wide flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-emerald-600 shrink-0" /> Mapped Tax Treaty Corridors
                    </div>
                    <p className="text-sm sm:text-base font-extrabold text-emerald-950 leading-relaxed">
                      {trackedMessage || computeLocalCorridors(form.residenceCountry, form.clientCountries, form.flowDirection).tracked_message}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(mappedCorridors.length > 0
                        ? mappedCorridors
                        : computeLocalCorridors(form.residenceCountry, form.clientCountries, form.flowDirection).mapped_corridors
                      ).map(cor => (
                        <span
                          key={cor}
                          className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-white border border-emerald-200 text-emerald-700 shadow-2xs"
                        >
                          {cor}
                        </span>
                      ))}
                    </div>
                    <div className="pt-2 sm:pt-3 border-t border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 text-xs text-gray-600">
                      <span>Flow Direction: <strong>{form.flowDirection}</strong></span>
                      <span className="font-bold text-emerald-700">DTAA Module Ready</span>
                    </div>
                  </div>

                  {/* CTAs */}
                  <div className="grid sm:grid-cols-2 gap-3 mb-5 sm:mb-6">
                    <button
                      onClick={() => onNavigateTab('calculator')}
                      className="btn-primary flex items-center justify-center gap-2 py-3 shadow-md text-xs sm:text-sm"
                    >
                      <TrendingUp className="w-4 h-4" /> Run DTAA Calculator
                    </button>
                    <button
                      onClick={() => onNavigateTab('simulator')}
                      className="btn-secondary flex items-center justify-center gap-2 py-3 shadow-sm text-xs sm:text-sm"
                    >
                      <Building2 className="w-4 h-4" /> Simulate HoldCo Structure
                    </button>
                  </div>

                  <button
                    onClick={handleReset}
                    className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1.5 mx-auto transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Re-run or update onboarding assessment
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Explanatory Guarantee & Compliance Cards */}
          <div className="lg:col-span-4 space-y-4">
            <div className="glass rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/80 shadow-md">
              <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> What Happens After Setup?
              </h3>
              <div className="space-y-2.5 sm:space-y-3 text-xs text-gray-600 leading-relaxed">
                <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100">
                  <span className="font-bold text-emerald-950 block mb-0.5">1. Treaty Benefit Mapping</span>
                  Section 90 relief calculation applied automatically to your international revenue streams.
                </div>
                <div className="p-3 bg-teal-50/70 rounded-xl border border-teal-100">
                  <span className="font-bold text-teal-950 block mb-0.5">2. TRC & Form 10F Filing Kit</span>
                  Pre-filled checklist of statutory documents required by US, UK & Singapore tax authorities.
                </div>
                <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100">
                  <span className="font-bold text-blue-950 block mb-0.5">3. Entity Structuring Strategy</span>
                  HoldCo parent assessment to eliminate capital gains and streamline cross-border dividends.
                </div>
              </div>
            </div>

            <div className="glass rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-white/80 shadow-xs flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-gray-900">100% Confidential & Secure</div>
                <div className="text-[11px] text-gray-500 leading-tight">
                  Your billing numbers and entity details are encrypted and never shared.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
