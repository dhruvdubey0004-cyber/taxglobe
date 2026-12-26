import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import Calculator from './components/Calculator';
import Simulator from './components/Simulator';
import TreatyRules from './components/TreatyRules';
import CorridorMaps from './components/CorridorMaps';
import AuthModal from './components/AuthModal';
import PrivacyPolicyModal from './components/PrivacyPolicyModal';
import FeedbackWidget from './components/FeedbackWidget';
import { ADMIN_ROUTE } from './utils';
import { trackPageView, trackEvent } from './utils/analytics';
import Toast from './components/Toast';
import TaxBot from './components/TaxBot';
import OnboardingModal from './components/OnboardingModal';
import OnboardingPage from './components/OnboardingPage';
import OnboardingLeads from './components/OnboardingLeads';
import ServicesPage from './components/ServicesPage';
import AdminPanel from './components/AdminPanel';
import { apiFetch } from './utils';

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2, ease: 'easeIn' } },
};

const USER_SOCIAL_LINKS = [
  {
    name: 'Threads',
    href: 'https://www.threads.com/@taxglobedtaa',
    badgeClass: 'bg-gray-950 text-white',
    hoverClass: 'hover:border-gray-400 hover:bg-white',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19.5 12a7.5 7.5 0 1 1-1.9-5" />
        <path d="M15.6 12a3.6 3.6 0 1 1-3.6-3.6c2 0 3.6 1.5 3.6 3.6v.8a2 2 0 0 0 3.9-.8" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/taxglobedtaa?lqvp=dm51aml2dTVwbHZj',
    badgeClass: 'bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white',
    hoverClass: 'hover:border-pink-300 hover:bg-white',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/taxglobedtaa/',
    badgeClass: 'bg-[#0A66C2] text-white',
    hoverClass: 'hover:border-blue-300 hover:bg-white',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <circle cx="7.2" cy="7.2" r="1.5" />
        <rect x="5.8" y="10.2" width="2.8" height="8" rx="0.6" />
        <path d="M10.6 10.2h2.7v1.1c.5-.8 1.4-1.3 2.7-1.3 2.1 0 3.2 1.3 3.2 3.8v4.4h-2.8v-4c0-1.1-.4-1.7-1.4-1.7s-1.5.7-1.5 1.8v3.9h-2.9v-8Z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com/@taxglobe-india?si=lYZfHP7WOVX6v-tz',
    badgeClass: 'bg-[#FF0000] text-white',
    hoverClass: 'hover:border-red-300 hover:bg-white',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <polygon points="9.5,7.8 16.8,12 9.5,16.2" />
      </svg>
    ),
  },
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/profile.php?id=61597723871894',
    badgeClass: 'bg-[#1877F2] text-white',
    hoverClass: 'hover:border-sky-300 hover:bg-white',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M13.6 20v-7.2h2.4l.4-2.8h-2.8V8.2c0-.8.2-1.4 1.4-1.4h1.5V4.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V10H8.2v2.8h2.4V20h3Z" />
      </svg>
    ),
  },
];

export default function App() {
  // Read tab from URL hash on load, default to 'onboarding'
  const getTabFromHash = () => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'admin') {
      window.location.hash = 'home';
      return 'home';
    }
    const valid = ['onboarding', 'services', 'home', 'calculator', 'simulator', 'treaties', 'corridors', ADMIN_ROUTE];
    return valid.includes(hash) ? hash : 'onboarding';
  };

  const [privacyOpen, setPrivacyOpen] = useState(false);

  const [activeTab, setActiveTab] = useState(getTabFromHash);
  const [apiStatus, setApiStatus] = useState('checking');
  const [authOpen, setAuthOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('taxglobe_user') || 'null'); } catch { return null; }
  });

  // Sync hash with active tab
  function changeTab(tab) {
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // Scroll restoration & scroll to top on mount
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  // On browser back/forward button
  useEffect(() => {
    const onHashChange = () => setActiveTab(getTabFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // GA4 Page View tracking on mount and route/tab changes
  useEffect(() => {
    const pagePath = `/${activeTab === 'home' ? '' : `#${activeTab}`}`;
    trackPageView(pagePath, `TaxGlobe — ${activeTab}`);
  }, [activeTab]);

  // Auto-sync fresh role from database on load
  useEffect(() => {
    const token = localStorage.getItem('taxglobe_token');
    if (!token) return;
    apiFetch('/api/auth/me')
      .then(res => {
        if (res?.user) {
          localStorage.setItem('taxglobe_user', JSON.stringify(res.user));
          if (res.token) localStorage.setItem('taxglobe_token', res.token);
          setUser(res.user);
        }
      })
      .catch(() => {});
  }, []);

  const showToast = (message, type = 'success') => setToast({ message, type });

  useEffect(() => {
    if (!user) return undefined;
    const IDLE_LIMIT_MS = 20 * 60 * 1000;
    let timerId = setTimeout(() => logout(true), IDLE_LIMIT_MS);
    const resetTimer = () => {
      clearTimeout(timerId);
      timerId = setTimeout(() => logout(true), IDLE_LIMIT_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach(ev => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      clearTimeout(timerId);
      events.forEach(ev => window.removeEventListener(ev, resetTimer));
    };
  }, [user]);

  function logout(autoExpired = false) {
    const rt = localStorage.getItem('taxglobe_refresh_token');
    if (rt) {
      apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: rt }),
      }).catch(() => {});
    }
    localStorage.removeItem('taxglobe_token');
    localStorage.removeItem('taxglobe_refresh_token');
    localStorage.removeItem('taxglobe_user');
    localStorage.removeItem('taxglobe_onboarded');
    localStorage.removeItem('taxglobe_onboarded_profile');
    sessionStorage.clear();
    setUser(null);
    if (activeTab === 'leads' || activeTab === ADMIN_ROUTE) {
      changeTab('home');
    }
    showToast(
      autoExpired
        ? 'Session expired after 20 minutes of inactivity. Please sign in again.'
        : 'Logged out successfully',
      autoExpired ? 'warning' : 'info'
    );
  }

  function handleLogin(newUser) {
    sessionStorage.clear();
    localStorage.removeItem('taxglobe_onboarded');
    localStorage.removeItem('taxglobe_onboarded_profile');
    setUser(newUser);
  }

  const sharedProps = { showToast, setApiStatus };

  const userKey = user?._id || user?.id || 'guest';

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden w-full">
      <Navbar
        activeTab={activeTab}
        setActiveTab={changeTab}
        user={user}
        apiStatus={apiStatus}
        onAuthClick={() => setAuthOpen(true)}
        onLogout={logout}
        onOpenOnboarding={() => setOnboardingOpen(true)}
      />

      <main className="pb-12 flex-1">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div key="home" {...pageVariants}>
              <HeroSection onGetStarted={changeTab} onOpenOnboarding={() => changeTab('onboarding')} />
            </motion.div>
          )}
          {activeTab === 'onboarding' && (
            <motion.div key={`onboarding-${userKey}`} {...pageVariants}>
              <OnboardingPage
                onNavigateTab={changeTab}
                showToast={showToast}
                user={user}
              />
            </motion.div>
          )}
          {activeTab === 'services' && (
            <motion.div key="services" {...pageVariants}>
              <ServicesPage onNavigateTab={changeTab} onOpenAuth={() => setAuthOpen(true)} />
            </motion.div>
          )}
          {activeTab === 'calculator' && (
            <motion.div key={`calculator-${userKey}`} {...pageVariants}>
              <Calculator key={`calc-${userKey}`} {...sharedProps} user={user} />
            </motion.div>
          )}
          {activeTab === 'simulator' && (
            <motion.div key={`simulator-${userKey}`} {...pageVariants}>
              <Simulator key={`sim-${userKey}`} {...sharedProps} user={user} />
            </motion.div>
          )}
          {activeTab === 'treaties' && (
            <motion.div key="treaties" {...pageVariants}>
              <TreatyRules {...sharedProps} />
            </motion.div>
          )}
          {activeTab === 'corridors' && (
            <motion.div key="corridors" {...pageVariants}>
              <CorridorMaps />
            </motion.div>
          )}
          {activeTab === ADMIN_ROUTE && (
            <motion.div key={`admin-${userKey}`} {...pageVariants}>
              {user?.role === 'Admin' ? (
                <AdminPanel
                  key={`admin-comp-${userKey}`}
                  user={user}
                  onOpenAuth={() => setAuthOpen(true)}
                  showToast={showToast}
                  setActiveTab={changeTab}
                />
              ) : (
                <div className="max-w-md mx-auto my-12 glass rounded-3xl p-8 text-center border border-white/80 shadow-xl">
                  <h2 className="text-xl font-extrabold text-gray-900 mb-2">Restricted Admin Access</h2>
                  <p className="text-xs text-gray-500 mb-5">
                    Authentication with Admin role and 2FA OTP verification is required to open this portal.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                  >
                    Sign In with 2FA
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Global Disclaimer Footer */}
      <footer className="glass border-t border-white/80 mt-auto py-6 px-3 sm:px-4 max-w-full overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
            <span className="font-bold text-gray-900 text-sm">TaxGlobe</span>
            <span className="text-gray-300">·</span>
            <span className="text-xs text-gray-500">Cross-Border Tax & Structure Optimization</span>
          </div>

          <div className="inline-flex items-center gap-2 bg-emerald-50/90 border border-emerald-200/80 rounded-2xl sm:rounded-full px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs text-emerald-800 font-medium shadow-xs text-center max-w-full leading-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Global Cross-Border DTAA &amp; Tax Intelligence — Consult a CA for Binding Filings</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-gray-500">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
            >
              Privacy Policy &amp; Data Deletion
            </button>
            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} TaxGlobe. All rights reserved.
            </p>
          </div>
        </div>

        {/* Social Media App Links — User Side Only */}
        {activeTab !== ADMIN_ROUTE && (
          <div className="max-w-7xl mx-auto mt-4 pt-4 border-t border-gray-200/60 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Connect with TaxGlobe
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {USER_SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow TaxGlobe on ${item.name}`}
                  onClick={() => trackEvent('social_link_click', { platform: item.name })}
                  className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-2xl bg-white/80 border border-gray-200/80 shadow-xs text-xs font-bold text-gray-700 transition-all hover:shadow-md hover:-translate-y-0.5 ${item.hoverClass}`}
                >
                  <span className={`w-7 h-7 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${item.badgeClass}`}>
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </footer>

      <PrivacyPolicyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        user={user}
        onAccountDeleted={() => logout(false)}
        showToast={showToast}
      />

      <AnimatePresence>
        {authOpen && (
          <AuthModal
            onClose={() => setAuthOpen(false)}
            onLogin={handleLogin}
            showToast={showToast}
          />
        )}
      </AnimatePresence>

      <OnboardingModal
        isOpen={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onComplete={(tab) => {
          setOnboardingOpen(false);
          if (tab) changeTab(tab);
        }}
        showToast={showToast}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
      <FeedbackWidget showToast={showToast} user={user} />
      <TaxBot key={`taxbot-${userKey}`} onNavigateTab={changeTab} />
    </div>
  );
}
