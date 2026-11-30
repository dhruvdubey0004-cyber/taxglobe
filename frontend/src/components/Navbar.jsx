import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe, Calculator, Layers, BookOpen, Map, LogOut,
  User, Menu, X, Wifi, WifiOff, Users, Sparkles, ChevronDown,
  ShieldCheck, Lock, Briefcase
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  user,
  apiStatus,
  onAuthClick,
  onLogout,
  onOpenOnboarding
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authDropdownOpen, setAuthDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setAuthDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const tabs = [
    { id: 'onboarding', label: 'Onboarding', icon: Sparkles },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'calculator', label: 'Calculator', icon: Calculator },
    { id: 'simulator', label: 'HoldCo Simulator', icon: Layers },
    { id: 'treaties', label: 'Treaty Rules', icon: BookOpen },
    { id: 'corridors', label: 'Corridors', icon: Map },
    ...(user?.role === 'Admin' ? [{ id: 'admin', label: 'Admin Panel', icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 border-b border-gray-200/60 shadow-[0_2px_15px_-4px_rgba(0,0,0,0.05)] transition-all">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5">
        <div className="flex items-center justify-between h-16 gap-2">

          {/* 1. Left: Brand Logo */}
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 shrink-0 text-left group transition-transform active:scale-95"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:shadow-emerald-500/30 transition-shadow">
              <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-gray-900 text-base sm:text-lg tracking-tight leading-none">
                  TaxGlobe
                </span>
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-md">
                  DTAA
                </span>
              </div>
              <p className="hidden 2xl:block text-[11px] text-gray-400 font-medium leading-none mt-1">
                Cross-Border Optimization
              </p>
            </div>
          </button>

          {/* 2. Center: Desktop Segmented Floating Navigation */}
          <nav className="hidden xl:flex items-center bg-gray-100/80 p-1 rounded-full border border-gray-200/60 shadow-inner min-w-0 overflow-x-auto scrollbar-none">
            {tabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`relative flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-gray-900'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 bg-white rounded-full shadow-sm border border-gray-200/50"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-600' : 'text-gray-400'}`} />
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* 3. Right: Status, Actions & Auth Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">

            {/* API Status Badge (Desktop only) */}
            <div
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                apiStatus === 'connected'
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-700'
                  : apiStatus === 'fallback'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-700'
                  : 'bg-gray-50 border-gray-200 text-gray-500'
              }`}
              title={apiStatus === 'connected' ? 'Connected to live MongoDB backend' : 'Running in fallback/demo mode'}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${
                apiStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`} />
              {apiStatus === 'connected' ? 'Live' : 'Demo'}
            </div>

            {/* Start Onboarding Button (Tablet/Desktop) */}
            <button
              onClick={() => setActiveTab('onboarding')}
              className="hidden md:inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-500 text-emerald-800 hover:text-white border border-emerald-200 hover:border-emerald-500 text-xs font-bold px-2.5 py-1.5 rounded-full shadow-xs hover:shadow-md transition-all active:scale-95 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quick Setup</span>
            </button>

            {/* User Profile or Sign In with Dropdown */}
            {user ? (
              <div className="flex items-center gap-1 sm:gap-1.5 pl-1 border-l border-gray-200/60" ref={dropdownRef}>
                <div className="relative">
                  <button
                    onClick={() => setAuthDropdownOpen(o => !o)}
                    className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200/80 p-1 sm:px-2.5 sm:py-1 rounded-full transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="hidden md:inline text-xs font-semibold text-gray-800 max-w-[80px] truncate">
                      {user.name?.split(' ')[0]}
                    </span>
                    {user.role === 'Admin' && (
                      <span className="hidden sm:inline text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                        Admin
                      </span>
                    )}
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                  </button>

                  {/* Profile Dropdown */}
                  <AnimatePresence>
                    {authDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-50 overflow-hidden"
                      >
                        <div className="px-3 py-2 border-b border-gray-100">
                          <p className="text-xs font-bold text-gray-900 truncate">{user.name}</p>
                          <p className="text-[10px] text-gray-400 truncate">{user.email}</p>
                          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded mt-1 inline-block">
                            Role: {user.role}
                          </span>
                        </div>

                        {user.role === 'Admin' && (
                          <button
                            onClick={() => {
                              setActiveTab('admin');
                              setAuthDropdownOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Admin Control Center
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setActiveTab('services');
                            setAuthDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                        >
                          <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                          Services Overview
                        </button>

                        <button
                          onClick={() => {
                            setActiveTab('onboarding');
                            setAuthDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                          Onboarding Setup
                        </button>

                        <div className="border-t border-gray-100 my-1" />

                        <button
                          onClick={() => {
                            setAuthDropdownOpen(false);
                            onLogout();
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Sign Out Icon (Desktop only) */}
                <button
                  onClick={onLogout}
                  className="hidden sm:flex p-1.5 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              /* Signed Out: Sign In button with dropdown */
              <div className="relative" ref={dropdownRef}>
                <div className="inline-flex rounded-full shadow-xs">
                  <button
                    onClick={onAuthClick}
                    className="btn-primary text-xs font-bold py-1.5 px-3 sm:py-2 sm:pl-4 sm:pr-2 rounded-l-full flex items-center gap-1"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => setAuthDropdownOpen(o => !o)}
                    className="btn-primary text-xs font-bold py-1.5 pr-2 pl-1 sm:py-2 sm:pr-3 sm:pl-1 rounded-r-full border-l border-emerald-400/40 hover:bg-emerald-600 transition-colors"
                    title="Account & Admin Menu"
                    aria-label="Account options"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${authDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                <AnimatePresence>
                  {authDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-50 overflow-hidden"
                    >
                      <button
                        onClick={() => {
                          setAuthDropdownOpen(false);
                          onAuthClick();
                        }}
                        className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-gray-800 hover:bg-gray-50 flex items-center gap-2.5 transition-colors"
                      >
                        <User className="w-4 h-4 text-gray-400" />
                        Sign In / Register
                      </button>

                      <div className="border-t border-gray-100 my-1" />

                      <button
                        onClick={() => {
                          setAuthDropdownOpen(false);
                          setActiveTab('admin');
                        }}
                        className="w-full text-left px-3.5 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2.5 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Admin Panel
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Mobile / Tablet Menu Toggle */}
            <button
              onClick={() => setMenuOpen(o => !o)}
              className="xl:hidden p-2 rounded-xl bg-gray-100/90 hover:bg-gray-200 text-gray-800 transition-colors shrink-0 flex items-center justify-center border border-gray-200/60"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-5 h-5 text-gray-900" /> : <Menu className="w-5 h-5 text-gray-900" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile & Tablet Dropdown Navigation */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="xl:hidden border-t border-gray-200/80 bg-white/98 backdrop-blur-2xl overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 space-y-1.5 max-h-[80vh] overflow-y-auto">
              {tabs.map(({ id, label, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => { setActiveTab(id); setMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                      isActive
                        ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
                      {label}
                    </div>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </button>
                );
              })}

              {/* Extra Mobile Actions */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                {user ? (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out ({user.name?.split(' ')[0]})
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onAuthClick();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                  >
                    <User className="w-4 h-4" /> Sign In / Create Account
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
