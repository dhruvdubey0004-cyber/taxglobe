import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, Users, FileText, KeyRound, Globe, Layers,
  Trash2, RefreshCw, Search, CheckCircle2, XCircle, AlertTriangle,
  Lock, TrendingUp, Filter, Phone, Mail, ChevronRight, Shield,
  UserPlus, Plus, X, Loader2, Eye, ArrowRight, ArrowLeftRight,
  IndianRupee, Sparkles, Building2, MapPin, Settings, Calculator,
  Edit2, Save, PlusCircle, ArrowUpDown, StickyNote, Download,
  BarChart3, MessageSquarePlus, Star
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiFetch, formatCurrency, getCountryInfo, WORLD_COUNTRIES, validateStrongPassword } from '../utils';

const COUNTRY_LOOKUP = {
  IN: { name: 'India', flag: '🇮🇳' },
  US: { name: 'United States', flag: '🇺🇸' },
  SG: { name: 'Singapore', flag: '🇸🇬' },
  UAE: { name: 'UAE', flag: '🇦🇪' },
  AE: { name: 'UAE', flag: '🇦🇪' },
  UK: { name: 'United Kingdom', flag: '🇬🇧' },
  GB: { name: 'United Kingdom', flag: '🇬🇧' },
  DE: { name: 'Germany', flag: '🇩🇪' },
  CA: { name: 'Canada', flag: '🇨🇦' },
  AU: { name: 'Australia', flag: '🇦🇺' },
};

const COUNTRY_FLAGS = {
  'USA': '🇺🇸',
  'United States': '🇺🇸',
  'US': '🇺🇸',
  'UK': '🇬🇧',
  'United Kingdom': '🇬🇧',
  'GB': '🇬🇧',
  'UAE': '🇦🇪',
  'AE': '🇦🇪',
  'Singapore': '🇸🇬',
  'SG': '🇸🇬',
  'Australia': '🇦🇺',
  'AU': '🇦🇺',
  'EU': '🇪🇺',
  'India': '🇮🇳',
  'IN': '🇮🇳',
  'Canada': '🇨🇦',
  'CA': '🇨🇦',
  'Germany': '🇩🇪',
  'DE': '🇩🇪',
  'Others': '🌐'
};

function getCountryFlag(nameOrCode) {
  if (!nameOrCode) return '🌐';
  const clean = String(nameOrCode).trim();
  if (COUNTRY_FLAGS[clean]) return COUNTRY_FLAGS[clean];
  if (COUNTRY_FLAGS[clean.toUpperCase()]) return COUNTRY_FLAGS[clean.toUpperCase()];
  return getCountryInfo(clean).flag || '🌐';
}

function getCountryDetails(code) {
  if (!code) return { name: 'Global', flag: '🌐' };
  const up = String(code).toUpperCase().trim();
  return COUNTRY_LOOKUP[up] || getCountryInfo(code);
}

export default function AdminPanel({ user, onOpenAuth, showToast }) {
  const [activeSubTab, setActiveSubTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [onboardingList, setOnboardingList] = useState([]);
  const [otpList, setOtpList] = useState([]);
  const [treatyList, setTreatyList] = useState([]);
  const [simulationList, setSimulationList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // ── Filter States for Users, Leads, and Simulations ─────────────
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [leadRoleFilter, setLeadRoleFilter] = useState('All');
  const [leadSegmentFilter, setLeadSegmentFilter] = useState('All');
  const [leadCorridorFilter, setLeadCorridorFilter] = useState('All');
  const [serviceLeadPkgFilter, setServiceLeadPkgFilter] = useState('All');
  const [serviceLeadStatusFilter, setServiceLeadStatusFilter] = useState('All');
  const [simCorridorFilter, setSimCorridorFilter] = useState('All');
  const [simIncomeFilter, setSimIncomeFilter] = useState('All');
  const [feedbackRatingFilter, setFeedbackRatingFilter] = useState('All');
  const [feedbackCategoryFilter, setFeedbackCategoryFilter] = useState('All');

  function resetAllFilters() {
    setSearchQuery('');
    setUserRoleFilter('All');
    setLeadRoleFilter('All');
    setLeadSegmentFilter('All');
    setLeadCorridorFilter('All');
    setServiceLeadPkgFilter('All');
    setServiceLeadStatusFilter('All');
    setSimCorridorFilter('All');
    setSimIncomeFilter('All');
    setFeedbackRatingFilter('All');
    setFeedbackCategoryFilter('All');
  }

  function exportToCSV(filename, headers, rows) {
    if (!rows || rows.length === 0) {
      showToast?.('No matching records to export', 'error');
      return;
    }
    const escapeCell = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map(row => row.map(escapeCell).join(','))
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast?.(`Exported ${rows.length} record${rows.length === 1 ? '' : 's'} to CSV`, 'success');
  }

  // ── NEW: Services, Corridors, Calculator Rules state ─────────────
  const [servicesList, setServicesList] = useState([]);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState({ code: '', name: '', price: '', priceSuffix: '', description: '', features: '', ctaText: '', badge: '', badgeColor: 'emerald', status: 'Active', sortOrder: 0 });
  const [savingService, setSavingService] = useState(false);

  const [corridorsList, setCorridorsList] = useState([]);
  const [showCorridorModal, setShowCorridorModal] = useState(false);
  const [editingCorridor, setEditingCorridor] = useState(null);
  const [corridorForm, setCorridorForm] = useState({ fromCountry: '', toCountry: '', whtRate: '', dtaaRate: '', notes: '', status: 'Active' });
  const [savingCorridor, setSavingCorridor] = useState(false);

  const [calcRules, setCalcRules] = useState({ defaultWhtRate: 20, dtaaRate: 10, gstRate: 18, notes: '' });
  const [calcRulesId, setCalcRulesId] = useState(null);
  const [savingCalcRules, setSavingCalcRules] = useState(false);

  // Add User Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [documentsList, setDocumentsList] = useState([]);
  const [backupsList, setBackupsList] = useState([]);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [feedbackList, setFeedbackList] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsRange, setAnalyticsRange] = useState('30d');
  const [analyticsChartType, setAnalyticsChartType] = useState('bar');
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'User',
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const isAdmin = user && user.role === 'Admin';

  async function loadAllAdminData() {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [statsRes, usersRes, onbRes, otpsRes, treatiesRes, simsRes, svcsRes, corrsRes, rulesRes, docsRes, backupsRes, feedbackRes, analyticsRes] = await Promise.allSettled([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/admin/users'),
        apiFetch('/api/admin/onboarding'),
        apiFetch('/api/admin/otps'),
        apiFetch('/api/admin/treaties'),
        apiFetch('/api/admin/simulations'),
        apiFetch('/api/admin/services/all'),
        apiFetch('/api/admin/corridors'),
        apiFetch('/api/admin/calculator-rules'),
        apiFetch('/api/admin/documents'),
        apiFetch('/api/admin/backups'),
        apiFetch('/api/admin/feedback'),
        apiFetch('/api/admin/analytics'),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.success) {
        setStats(statsRes.value.data);
      }
      if (usersRes.status === 'fulfilled' && usersRes.value?.data) {
        setUsersList(usersRes.value.data);
      }
      if (onbRes.status === 'fulfilled' && onbRes.value?.data) {
        setOnboardingList(onbRes.value.data);
      }
      if (otpsRes.status === 'fulfilled' && otpsRes.value?.data) {
        setOtpList(otpsRes.value.data);
      }
      if (treatiesRes.status === 'fulfilled' && treatiesRes.value?.data) {
        setTreatyList(treatiesRes.value.data);
      }
      if (simsRes.status === 'fulfilled' && simsRes.value?.data) {
        setSimulationList(simsRes.value.data);
      }
      if (svcsRes.status === 'fulfilled' && svcsRes.value?.data) {
        setServicesList(svcsRes.value.data);
      }
      if (corrsRes.status === 'fulfilled' && corrsRes.value?.data) {
        setCorridorsList(corrsRes.value.data);
      }
      if (rulesRes.status === 'fulfilled' && rulesRes.value?.data) {
        const r = rulesRes.value.data;
        setCalcRules({ defaultWhtRate: r.defaultWhtRate, dtaaRate: r.dtaaRate, gstRate: r.gstRate, notes: r.notes || '' });
        setCalcRulesId(r._id);
      }
      if (docsRes.status === 'fulfilled' && docsRes.value?.data) {
        setDocumentsList(docsRes.value.data);
      }
      if (backupsRes.status === 'fulfilled' && backupsRes.value?.data) {
        setBackupsList(backupsRes.value.data);
      }
      if (feedbackRes.status === 'fulfilled' && feedbackRes.value?.data) {
        setFeedbackList(feedbackRes.value.data);
      }
      if (analyticsRes.status === 'fulfilled' && analyticsRes.value?.data) {
        setAnalyticsData(analyticsRes.value.data);
      }
    } catch (err) {
      showToast?.(`Error loading admin data: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllAdminData();
  }, [user]);

  // Actions
  async function handleRoleChange(userId, newRole) {
    try {
      const res = await apiFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      if (res.success) {
        showToast?.(`User role updated to ${newRole}`, 'success');
        setUsersList(prev => prev.map(u => (u._id === userId ? { ...u, role: newRole } : u)));
      }
    } catch (err) {
      showToast?.(`Failed to update role: ${err.message}`, 'error');
    }
  }

  async function handleDeleteUser(userId) {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await apiFetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      showToast?.('User deleted', 'success');
      setUsersList(prev => prev.filter(u => u._id !== userId));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.email.trim() || !newUserForm.password) {
      showToast?.('Please fill in name, email, and password', 'error');
      return;
    }
    if (!validateStrongPassword(newUserForm.password).valid) {
      showToast?.('Strong Password Policy: min 8 chars with at least 1 number and 1 symbol', 'error');
      return;
    }
    setCreatingUser(true);
    try {
      const res = await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUserForm),
      });
      if (res.success) {
        showToast?.(`User "${res.data.name}" added successfully!`, 'success');
        setUsersList(prev => [res.data, ...prev]);
        setShowAddUserModal(false);
        setNewUserForm({ name: '', email: '', password: '', role: 'User' });
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to add user', 'error');
    } finally {
      setCreatingUser(false);
    }
  }

  async function handleVerifyOnboarding(id, verificationStatus) {
    try {
      const res = await apiFetch(`/api/admin/onboarding/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      });
      if (res.success && res.data) {
        setOnboardingList(prev => prev.map(item => (item._id === id ? res.data : item)));
        showToast?.(`Lead verification marked ${verificationStatus}`, 'success');
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to update KYC verification', 'error');
    }
  }

  async function handleVerifyDocument(id, status) {
    try {
      const res = await apiFetch(`/api/admin/documents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (res.success && res.data) {
        setDocumentsList(prev => prev.map(doc => (doc._id === id ? { ...doc, status: res.data.status } : doc)));
        showToast?.(`Document ${status}`, 'success');
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to update document status', 'error');
    }
  }

  async function handleRunBackup() {
    setCreatingBackup(true);
    try {
      const res = await apiFetch('/api/admin/backups', { method: 'POST' });
      showToast?.(res.message || 'Encrypted backup snapshot saved.', 'success');
      const listRes = await apiFetch('/api/admin/backups');
      if (listRes?.data) setBackupsList(listRes.data);
    } catch (err) {
      showToast?.(err.message || 'Backup failed', 'error');
    } finally {
      setCreatingBackup(false);
    }
  }

  async function handleDeleteFeedback(id) {
    if (!window.confirm('Delete this feedback entry?')) return;
    try {
      await apiFetch(`/api/admin/feedback/${id}`, { method: 'DELETE' });
      showToast?.('Feedback entry removed', 'success');
      setFeedbackList(prev => prev.filter(item => item._id !== id));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  async function handleDeleteOnboarding(id) {
    if (!window.confirm('Delete this onboarding lead entry?')) return;
    try {
      await apiFetch(`/api/admin/onboarding/${id}`, { method: 'DELETE' });
      showToast?.('Onboarding entry deleted', 'success');
      setOnboardingList(prev => prev.filter(item => item._id !== id));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  async function handleDeleteOtp(id) {
    try {
      await apiFetch(`/api/admin/otps/${id}`, { method: 'DELETE' });
      showToast?.('OTP entry removed', 'success');
      setOtpList(prev => prev.filter(o => o._id !== id));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  async function handleDeleteTreaty(id) {
    if (!window.confirm('Delete this treaty configuration?')) return;
    try {
      await apiFetch(`/api/admin/treaties/${id}`, { method: 'DELETE' });
      showToast?.('Treaty removed', 'success');
      setTreatyList(prev => prev.filter(t => t._id !== id));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  // ── SERVICE PRICING handlers ──────────────────────────────────────
  function openServiceModal(svc = null) {
    if (svc) {
      setEditingService(svc);
      setServiceForm({
        code: svc.code, name: svc.name, price: svc.price,
        priceSuffix: svc.priceSuffix || '', description: svc.description || '',
        features: Array.isArray(svc.features) ? svc.features.join('\n') : '',
        ctaText: svc.ctaText || '', badge: svc.badge || '',
        badgeColor: svc.badgeColor || 'emerald', status: svc.status || 'Active',
        sortOrder: svc.sortOrder ?? 0,
      });
    } else {
      setEditingService(null);
      setServiceForm({ code: '', name: '', price: '', priceSuffix: '', description: '', features: '', ctaText: '', badge: '', badgeColor: 'emerald', status: 'Active', sortOrder: 0 });
    }
    setShowServiceModal(true);
  }

  async function handleSaveService(e) {
    e.preventDefault();
    setSavingService(true);
    try {
      const payload = {
        ...serviceForm,
        features: serviceForm.features.split('\n').map(f => f.trim()).filter(Boolean),
        sortOrder: Number(serviceForm.sortOrder) || 0,
      };
      let res;
      if (editingService) {
        res = await apiFetch(`/api/admin/services/${editingService._id}`, { method: 'PUT', body: JSON.stringify(payload) });
        if (res.success) setServicesList(prev => prev.map(s => s._id === editingService._id ? res.data : s));
      } else {
        res = await apiFetch('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
        if (res.success) setServicesList(prev => [...prev, res.data]);
      }
      showToast?.('Service saved!', 'success');
      setShowServiceModal(false);
    } catch (err) {
      showToast?.(err.message || 'Save failed', 'error');
    } finally {
      setSavingService(false);
    }
  }

  async function handleDeleteService(id) {
    if (!window.confirm('Delete this service?')) return;
    try {
      await apiFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
      showToast?.('Service removed', 'success');
      setServicesList(prev => prev.filter(s => s._id !== id));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  // ── CORRIDOR handlers ─────────────────────────────────────────────
  function openCorridorModal(c = null) {
    if (c) {
      setEditingCorridor(c);
      setCorridorForm({
        fromCountry: c.fromCountry,
        toCountry: c.toCountry,
        whtRate: c.whtRate || '',
        dtaaRate: c.dtaaRate || '',
        highlight: c.highlight || '',
        notes: c.notes || '',
        status: c.status || 'Active',
      });
    } else {
      setEditingCorridor(null);
      setCorridorForm({
        fromCountry: 'India',
        toCountry: 'United States',
        whtRate: '20%',
        dtaaRate: '15%',
        highlight: '',
        notes: '',
        status: 'Active',
      });
    }
    setShowCorridorModal(true);
  }

  async function handleSaveCorridor(e) {
    e.preventDefault();
    setSavingCorridor(true);
    try {
      let res;
      if (editingCorridor) {
        res = await apiFetch(`/api/admin/corridors/${editingCorridor._id}`, { method: 'PUT', body: JSON.stringify(corridorForm) });
        if (res.success) setCorridorsList(prev => prev.map(c => c._id === editingCorridor._id ? res.data : c));
      } else {
        res = await apiFetch('/api/admin/corridors', { method: 'POST', body: JSON.stringify(corridorForm) });
        if (res.success) setCorridorsList(prev => [...prev, res.data]);
      }
      showToast?.('Corridor saved!', 'success');
      setShowCorridorModal(false);
    } catch (err) {
      showToast?.(err.message || 'Save failed', 'error');
    } finally {
      setSavingCorridor(false);
    }
  }

  async function handleDeleteCorridor(id) {
    if (!window.confirm('Delete this corridor?')) return;
    try {
      await apiFetch(`/api/admin/corridors/${id}`, { method: 'DELETE' });
      showToast?.('Corridor removed', 'success');
      setCorridorsList(prev => prev.filter(c => c._id !== id));
    } catch (err) {
      showToast?.(`Delete failed: ${err.message}`, 'error');
    }
  }

  // ── CALCULATOR RULES handler ──────────────────────────────────────
  async function handleSaveCalcRules(e) {
    e.preventDefault();
    setSavingCalcRules(true);
    try {
      const res = await apiFetch('/api/admin/calculator-rules', { method: 'PUT', body: JSON.stringify(calcRules) });
      if (res.success) showToast?.('Calculator rules updated!', 'success');
    } catch (err) {
      showToast?.(err.message || 'Save failed', 'error');
    } finally {
      setSavingCalcRules(false);
    }
  }

  // ── SERVICE LEAD Status/Notes handler ────────────────────────────
  async function handleUpdateLeadStatus(id, field, value) {
    try {
      const res = await apiFetch(`/api/admin/onboarding/${id}`, { method: 'PATCH', body: JSON.stringify({ [field]: value }) });
      if (res.success) {
        setOnboardingList(prev => prev.map(item => item._id === id ? { ...item, [field]: value } : item));
        showToast?.(`Lead ${field} updated`, 'success');
      }
    } catch (err) {
      showToast?.(`Update failed: ${err.message}`, 'error');
    }
  }

  // If not logged in as admin
  if (!user || user.role !== 'Admin') {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <div className="glass rounded-3xl p-8 text-center shadow-xl border border-white/80">
          <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-500 shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Admin Portal Restricted</h3>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            {user
              ? `You are logged in as "${user.name}" (${user.role}). Only users with "Admin" privilege can access the TaxGlobe control center.`
              : 'Please sign in with an Admin account to manage users, onboarding leads, treaties, and security audit logs.'}
          </p>
          <button
            onClick={onOpenAuth}
            className="btn-primary w-full py-3 shadow-md flex items-center justify-center gap-2 text-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            {user ? 'Switch / Sign in as Admin' : 'Sign In as Admin'}
          </button>
        </div>
      </div>
    );
  }

  const serviceLeadsList = onboardingList.filter(item => item.isServiceEnquiry || item.serviceCode);
  const pureOnboardingList = onboardingList.filter(item => !item.isServiceEnquiry && !item.serviceCode);

  const navTabs = [
    { id: 'overview', label: 'Dashboard Overview', icon: TrendingUp },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'feedback', label: `Feedback (${feedbackList.length})`, icon: MessageSquarePlus },
    { id: 'users', label: `Users (${usersList.length})`, icon: Users },
    { id: 'onboarding', label: `Onboarding Leads (${pureOnboardingList.length})`, icon: FileText },
    { id: 'service-leads', label: `Service Leads (${serviceLeadsList.length})`, icon: Sparkles },
    { id: 'documents', label: `KYC Docs (${documentsList.length})`, icon: ShieldCheck },
    { id: 'otps', label: `OTP Audits (${otpList.length})`, icon: KeyRound },
    { id: 'treaties', label: `Treaties (${treatyList.length})`, icon: Globe },
    { id: 'simulations', label: `Simulations (${simulationList.length})`, icon: Layers },
    { id: 'services-mgmt', label: `Services & Pricing (${servicesList.length})`, icon: IndianRupee },
    { id: 'corridors-mgmt', label: `Corridors (${corridorsList.length})`, icon: MapPin },
    { id: 'calc-rules', label: 'Calculator Rules', icon: Calculator },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Header */}
      <div className="glass rounded-3xl p-6 sm:p-8 border border-white/80 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
              <Shield className="w-3.5 h-3.5 text-emerald-700" /> Super Admin Portal
            </span>
            <span className="text-xs text-gray-400">Live Production Control</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            TaxGlobe Central Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Real-time management for users, cross-border onboarding submissions, DTAA treaty corridors, and security verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadAllAdminData}
            disabled={loading}
            className="btn-secondary py-2 px-4 text-xs font-bold flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {/* Sub navigation bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {navTabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeSubTab === id;
          return (
            <button
              key={id}
              onClick={() => { setActiveSubTab(id); resetAllFilters(); }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                  : 'bg-white/80 text-gray-600 border-gray-200/80 hover:bg-white hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="glass p-4 rounded-2xl border border-white/80 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-gray-900">{usersList.length}</div>
              <div className="text-xs font-semibold text-gray-500">Registered Users</div>
              <div className="text-[10px] text-blue-600 font-medium mt-0.5">Founders, CAs & Admins</div>
            </div>

            <div className="glass p-4 rounded-2xl border border-white/80 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
                <FileText className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-gray-900">{pureOnboardingList.length}</div>
              <div className="text-xs font-semibold text-gray-500">Onboarding Profiles</div>
              <div className="text-[10px] text-emerald-600 font-medium mt-0.5">
                {pureOnboardingList.filter(o => o.emailVerified).length} Verified OTP
              </div>
            </div>

            <div className="glass p-4 rounded-2xl border border-white/80 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-purple-900">{serviceLeadsList.length}</div>
              <div className="text-xs font-semibold text-gray-500">Service Enquiries</div>
              <div className="text-[10px] text-purple-600 font-medium mt-0.5">SRV-01, 02 & 03 Leads</div>
            </div>

            <div className="glass p-4 rounded-2xl border border-white/80 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-2.5">
                <Globe className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-gray-900">{treatyList.length}</div>
              <div className="text-xs font-semibold text-gray-500">DTAA Treaties</div>
              <div className="text-[10px] text-teal-600 font-medium mt-0.5">US, SG, UAE, UK, etc.</div>
            </div>

            <div className="glass p-4 rounded-2xl border border-white/80 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5">
                <Layers className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-gray-900">{simulationList.length}</div>
              <div className="text-xs font-semibold text-gray-500">Entity Simulations</div>
              <div className="text-[10px] text-amber-600 font-medium mt-0.5">HoldCo & Structuring</div>
            </div>
          </div>

          {/* Breakdown cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="glass rounded-3xl p-6 border border-white/80 shadow-sm">
              <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" /> Users Role Distribution
              </h3>
              <div className="space-y-2">
                {['Admin', 'CA', 'Founder', 'User'].map(role => {
                  const count = usersList.filter(u => u.role === role).length;
                  const pct = usersList.length ? Math.round((count / usersList.length) * 100) : 0;
                  return (
                    <div key={role} className="flex items-center justify-between p-3 rounded-xl bg-gray-50/70 border border-gray-100">
                      <span className="text-xs font-bold text-gray-800">{role}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500">{count} users ({pct}%)</span>
                        <div className="w-24 bg-gray-200 h-2 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass rounded-3xl p-6 border border-white/80 shadow-sm">
              <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" /> Onboarding by Business Segment
              </h3>
              <div className="space-y-2">
                {['SaaS', 'Agency', 'Freelancer', 'Export'].map(type => {
                  const count = onboardingList.filter(o => o.businessType === type).length;
                  const pct = onboardingList.length ? Math.round((count / onboardingList.length) * 100) : 0;
                  return (
                    <div key={type} className="flex items-center justify-between p-3 rounded-xl bg-gray-50/70 border border-gray-100">
                      <span className="text-xs font-bold text-gray-800">{type}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500">{count} submissions ({pct}%)</span>
                        <div className="w-24 bg-gray-200 h-2 rounded-full overflow-hidden">
                          <div className="bg-teal-500 h-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* #14 Off-Site Daily Backup Snapshot Control Card */}
          <div className="glass rounded-3xl p-6 border border-white/80 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600" /> Automated Daily Off-Site Backups (30-Day Retention)
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Compressed database snapshots stored outside the web directory (`npm run backup` daily cron or manual trigger).
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunBackup}
                disabled={creatingBackup}
                className="btn-primary py-2 px-4 text-xs flex items-center gap-1.5 self-start sm:self-auto"
              >
                {creatingBackup ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                {creatingBackup ? 'Creating Snapshot...' : 'Create Off-Site Backup'}
              </button>
            </div>
            {backupsList.length === 0 ? (
              <div className="text-xs text-gray-400 bg-gray-50/80 border border-gray-100 rounded-xl p-3">
                No manual snapshots created in this container yet. Trigger a snapshot above or schedule `npm run backup`.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {backupsList.slice(0, 6).map(b => (
                  <div key={b.filename} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 text-xs">
                    <div className="font-mono font-bold text-emerald-900 truncate">{b.filename}</div>
                    <div className="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                      <span>{b.sizeBytes ? `${(b.sizeBytes / 1024).toFixed(1)} KB` : 'Snapshot'}</span>
                      <span>{b.createdAt ? new Date(b.createdAt).toLocaleString() : '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. USERS TAB */}
      {activeSubTab === 'users' && (() => {
        const filteredUsers = usersList.filter(u => {
          const matchesSearch =
            !searchQuery ||
            u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.email?.toLowerCase().includes(searchQuery.toLowerCase());
          const matchesRole = userRoleFilter === 'All' || (u.role || 'User') === userRoleFilter;
          return matchesSearch && matchesRole;
        });

        return (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Registered Users <span className="text-xs font-semibold text-gray-400">({filteredUsers.length} shown)</span>
              </h3>
              <p className="text-xs text-gray-500">Manage user roles and platform access credentials.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="input-field pl-9 py-2 text-xs w-48 sm:w-56"
                />
              </div>
              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
                <select
                  value={userRoleFilter}
                  onChange={e => setUserRoleFilter(e.target.value)}
                  className="w-auto bg-white/90 border border-gray-200 rounded-xl pl-8 pr-7 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="All">All Roles</option>
                  <option value="User">User</option>
                  <option value="Founder">Founder</option>
                  <option value="CA">CA</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              {(searchQuery || userRoleFilter !== 'All') && (
                <button
                  onClick={() => { setSearchQuery(''); setUserRoleFilter('All'); }}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-2.5 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => exportToCSV(
                  'taxglobe_users',
                  ['Name', 'Email', 'Role', 'Joined Date'],
                  filteredUsers.map(u => [
                    u.name || '',
                    u.email || '',
                    u.role || 'User',
                    u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''
                  ])
                )}
                className="btn-secondary py-2 px-3 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                title="Export filtered users to CSV"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={() => setShowAddUserModal(true)}
                className="btn-primary py-2 px-3.5 text-xs flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add User</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Joined</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map(u => (
                    <tr key={u._id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                            {u.name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <span className="font-bold text-gray-900">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gray-600 font-mono">{u.email}</td>
                      <td className="py-3 px-3">
                        <select
                          value={u.role || 'User'}
                          onChange={e => handleRoleChange(u._id, e.target.value)}
                          className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-1 font-semibold text-gray-700"
                        >
                          <option value="User">User</option>
                          <option value="Founder">Founder</option>
                          <option value="CA">CA</option>
                          <option value="Admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-gray-400">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleDeleteUser(u._id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-xs">
                No users match your search or role filter.
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* 3. ONBOARDING LEADS TAB */}
      {activeSubTab === 'onboarding' && (() => {
        const segmentOptions = Array.from(new Set(
          pureOnboardingList.map(i => i.serviceType || i.businessType || 'Software / SaaS').filter(Boolean)
        )).sort();

        const corridorOptions = Array.from(new Set(
          pureOnboardingList.flatMap(i => {
            const resCountry = i.residenceCountry || i.country || 'India';
            const clients = Array.isArray(i.clientCountries) && i.clientCountries.length > 0 ? i.clientCountries : ['USA'];
            return Array.isArray(i.mapped_corridors) && i.mapped_corridors.length > 0
              ? i.mapped_corridors
              : [`${resCountry} -> ${clients[0] || 'USA'}`];
          }).filter(Boolean)
        )).sort();

        const filteredLeads = pureOnboardingList.filter(item => {
          const resCountry = item.residenceCountry || item.country || 'India';
          const clients = Array.isArray(item.clientCountries) && item.clientCountries.length > 0 ? item.clientCountries : ['USA'];
          const corridors = Array.isArray(item.mapped_corridors) && item.mapped_corridors.length > 0
            ? item.mapped_corridors
            : [`${resCountry} -> ${clients[0] || 'USA'}`];
          const segment = item.serviceType || item.businessType || 'Software / SaaS';
          const role = item.role || 'User';

          const matchesRole = leadRoleFilter === 'All' || role === leadRoleFilter;
          const matchesSegment = leadSegmentFilter === 'All' || segment === leadSegmentFilter;
          const matchesCorridor = leadCorridorFilter === 'All' || corridors.includes(leadCorridorFilter);

          if (!matchesRole || !matchesSegment || !matchesCorridor) return false;
          if (!searchQuery) return true;
          const q = searchQuery.toLowerCase();
          return (
            item.name?.toLowerCase().includes(q) ||
            item.email?.toLowerCase().includes(q) ||
            item.role?.toLowerCase().includes(q) ||
            item.country?.toLowerCase().includes(q) ||
            item.residenceCountry?.toLowerCase().includes(q) ||
            item.serviceType?.toLowerCase().includes(q) ||
            item.businessType?.toLowerCase().includes(q) ||
            item.primaryCurrency?.toLowerCase().includes(q) ||
            item.flowDirection?.toLowerCase().includes(q) ||
            item.annualVolume?.toLowerCase().includes(q) ||
            item.monthlyBilling?.toLowerCase().includes(q) ||
            clients.some(c => c.toLowerCase().includes(q)) ||
            corridors.some(m => m.toLowerCase().includes(q))
          );
        });

        const hasActiveFilter = searchQuery || leadRoleFilter !== 'All' || leadSegmentFilter !== 'All' || leadCorridorFilter !== 'All';

        return (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">Onboarding Submissions</h3>
                  <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                    {filteredLeads.length} of {pureOnboardingList.length} Shown
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Every prospect who submitted cross-border tax onboarding setup, including Step 3 corridor mappings.
                </p>
              </div>
              <button
                onClick={() => exportToCSV(
                  'taxglobe_onboarding_leads',
                  ['Name', 'Role', 'Email', 'Phone', 'OTP Status', 'Segment / Service', 'Residence Country', 'Client Countries', 'Mapped Corridors', 'Flow Direction', 'Currency', 'Annual Volume', 'Date'],
                  filteredLeads.map(item => {
                    const resCountry = item.residenceCountry || item.country || 'India';
                    const clients = Array.isArray(item.clientCountries) && item.clientCountries.length > 0 ? item.clientCountries : ['USA'];
                    const corridors = Array.isArray(item.mapped_corridors) && item.mapped_corridors.length > 0 ? item.mapped_corridors : [`${resCountry} -> ${clients[0] || 'USA'}`];
                    return [
                      item.name || '',
                      item.role || 'User',
                      item.email || '',
                      item.phone || '',
                      item.emailVerified ? 'Verified' : 'Pending',
                      item.serviceType || item.businessType || 'Software / SaaS',
                      resCountry,
                      clients.join('; '),
                      corridors.join('; '),
                      item.flowDirection || 'I receive money from abroad',
                      item.primaryCurrency || 'INR',
                      item.annualVolume || item.monthlyBilling || '₹10L - ₹50 Lakhs',
                      item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''
                    ];
                  })
                )}
                className="btn-secondary py-2 px-3.5 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search leads, corridors, countries..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="input-field pl-9 py-2 text-xs w-full"
                />
              </div>
              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
                <select
                  value={leadRoleFilter}
                  onChange={e => setLeadRoleFilter(e.target.value)}
                  className="w-auto bg-white/90 border border-gray-200 rounded-xl pl-8 pr-7 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="All">All Roles</option>
                  <option value="User">User</option>
                  <option value="Founder">Founder</option>
                  <option value="CA">CA</option>
                </select>
              </div>
              <select
                value={leadSegmentFilter}
                onChange={e => setLeadSegmentFilter(e.target.value)}
                className="w-auto bg-white/90 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="All">All Segments</option>
                {segmentOptions.map(seg => (
                  <option key={seg} value={seg}>{seg}</option>
                ))}
              </select>
              <select
                value={leadCorridorFilter}
                onChange={e => setLeadCorridorFilter(e.target.value)}
                className="w-auto bg-white/90 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="All">All Corridors</option>
                {corridorOptions.map(cor => (
                  <option key={cor} value={cor}>{cor}</option>
                ))}
              </select>
              {hasActiveFilter && (
                <button
                  onClick={() => { setSearchQuery(''); setLeadRoleFilter('All'); setLeadSegmentFilter('All'); setLeadCorridorFilter('All'); }}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-2.5 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Lead / Company</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">OTP Status</th>
                  <th className="py-3 px-3">KYC &amp; Approval</th>
                  <th className="py-3 px-3">Service / Business</th>
                  <th className="py-3 px-3">Corridors & Clients (Step 3)</th>
                  <th className="py-3 px-3">Flow & Currency</th>
                  <th className="py-3 px-3">Annual Volume</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredLeads.map(item => {
                    const resCountry = item.residenceCountry || item.country || 'India';
                    const clients = Array.isArray(item.clientCountries) && item.clientCountries.length > 0
                      ? item.clientCountries
                      : ['USA'];
                    const corridors = Array.isArray(item.mapped_corridors) && item.mapped_corridors.length > 0
                      ? item.mapped_corridors
                      : [`${resCountry} -> ${clients[0] || 'USA'}`];
                    const service = item.serviceType || item.businessType || 'Software / SaaS';
                    const volume = item.annualVolume || item.monthlyBilling || '₹10L - ₹50 Lakhs';
                    const currency = item.primaryCurrency || 'INR';
                    const flow = item.flowDirection || 'I receive money from abroad';

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-gray-50/70 transition-colors cursor-pointer group"
                        onClick={() => setSelectedLead(item)}
                      >
                        {/* Lead / Company */}
                        <td className="py-3 px-3 font-bold text-gray-900">
                          <div className="flex items-center gap-1.5">
                            <span className="group-hover:text-emerald-700 transition-colors">{item.name}</span>
                          </div>
                          <div className="text-[10px] text-gray-400 font-mono">ID: {item._id?.slice(-6) || '—'}</div>
                        </td>

                        {/* Role */}
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            item.role === 'Founder'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.role === 'CA'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-gray-100 text-gray-700 border border-gray-200'
                          }`}>
                            {item.role || 'User'}
                          </span>
                        </td>

                        {/* Contact */}
                        <td className="py-3 px-3">
                          <div className="space-y-0.5">
                            {item.email && (
                              <div className="flex items-center gap-1 text-gray-600 font-mono text-[11px]">
                                <Mail className="w-3 h-3 text-gray-400 shrink-0" /> {item.email}
                              </div>
                            )}
                            {item.phone && (
                              <div className="flex items-center gap-1 text-gray-500 text-[11px]">
                                <Phone className="w-3 h-3 text-gray-400 shrink-0" /> {item.phone}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* OTP Status */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          {item.emailVerified ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3 text-amber-600" /> Pending
                            </span>
                          )}
                        </td>

                        {/* KYC & Encrypted Fields Approval */}
                        <td className="py-3 px-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          <div className="space-y-1">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              item.verificationStatus === 'Verified'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : item.verificationStatus === 'Rejected'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}>
                              {item.verificationStatus || 'Pending'}
                            </span>
                            {(item.panNumber || item.aadharNumber) && (
                              <div className="text-[10px] font-mono text-gray-500">
                                {item.panNumber ? `PAN: ${item.panNumber}` : ''}
                                {item.panNumber && item.aadharNumber ? ' · ' : ''}
                                {item.aadharNumber ? `UID: ${item.aadharNumber}` : ''}
                              </div>
                            )}
                            <div className="flex items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleVerifyOnboarding(item._id, 'Verified')}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVerifyOnboarding(item._id, 'Rejected')}
                                className="px-2 py-0.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Service / Business */}
                        <td className="py-3 px-3">
                          <span className="font-semibold text-gray-800 bg-gray-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                            {service}
                          </span>
                        </td>

                        {/* Step 3: Residence & Clients (Corridors) */}
                        <td className="py-3 px-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-gray-900 inline-flex items-center gap-1 bg-white border border-gray-200 px-1.5 py-0.5 rounded text-[11px]">
                                <span>{getCountryFlag(resCountry)}</span> {resCountry}
                              </span>
                              <ArrowRight className="w-3 h-3 text-emerald-600 shrink-0" />
                              <div className="flex items-center gap-1 flex-wrap">
                                {clients.map(c => (
                                  <span
                                    key={c}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[10px]"
                                  >
                                    <span>{getCountryFlag(c)}</span> {c}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {/* Mapped Corridors chips */}
                            <div className="flex items-center gap-1 flex-wrap">
                              {corridors.slice(0, 2).map(cor => (
                                <span
                                  key={cor}
                                  className="inline-flex items-center text-[10px] font-mono font-medium text-emerald-700 bg-emerald-100/60 px-1.5 py-0.2 rounded"
                                >
                                  {cor}
                                </span>
                              ))}
                              {corridors.length > 2 && (
                                <span className="text-[10px] font-bold text-emerald-600">
                                  +{corridors.length - 2} more
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Step 3: Flow & Currency */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="space-y-1">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              flow === 'Both'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : flow === 'I pay money abroad'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-teal-50 text-teal-700 border border-teal-200'
                            }`}>
                              <ArrowLeftRight className="w-2.5 h-2.5" />
                              {flow === 'Both' ? 'Both (In & Out)' : flow === 'I pay money abroad' ? 'Outbound' : 'Inbound'}
                            </span>
                            <div>
                              <span className="inline-flex items-center font-mono font-bold text-[10px] bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded">
                                {currency}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Step 3: Cross-Border Volume */}
                        <td className="py-3 px-3 font-semibold text-emerald-700 whitespace-nowrap">
                          {volume}
                        </td>

                        {/* Date */}
                        <td className="py-3 px-3 text-gray-400 whitespace-nowrap">
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setSelectedLead(item)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium"
                              title="View full Step 3 cross-border breakdown"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Details</span>
                            </button>
                            <button
                              onClick={() => handleDeleteOnboarding(item._id)}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            {filteredLeads.length === 0 && (
              <div className="text-center py-10 text-gray-400 text-xs">
                {pureOnboardingList.length === 0 ? 'No onboarding profile submissions found.' : 'No onboarding leads match your selected filters.'}
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* 4. SERVICE LEADS TAB */}
      {activeSubTab === 'service-leads' && (() => {
        const pkgOptions = Array.from(new Set([
          'SRV-01',
          'SRV-02',
          'SRV-03',
          ...servicesList.map(s => s.code),
          ...serviceLeadsList.map(i => i.serviceCode),
        ].filter(Boolean))).sort();
        const filteredServiceLeads = serviceLeadsList.filter(item => {
          const matchesPkg = serviceLeadPkgFilter === 'All' || item.serviceCode === serviceLeadPkgFilter;
          const matchesStatus = serviceLeadStatusFilter === 'All' || (item.status || 'Pending') === serviceLeadStatusFilter;
          if (!matchesPkg || !matchesStatus) return false;
          if (!searchQuery) return true;
          const q = searchQuery.toLowerCase();
          return (
            item.name?.toLowerCase().includes(q) ||
            item.email?.toLowerCase().includes(q) ||
            item.phone?.toLowerCase().includes(q) ||
            item.companyName?.toLowerCase().includes(q) ||
            item.serviceCode?.toLowerCase().includes(q) ||
            item.serviceName?.toLowerCase().includes(q) ||
            item.panNumber?.toLowerCase().includes(q) ||
            item.preferredJurisdiction?.toLowerCase().includes(q) ||
            item.monthlyCrossBorderIncome?.toLowerCase().includes(q) ||
            item.businessType?.toLowerCase().includes(q) ||
            item.annualTurnover?.toLowerCase().includes(q) ||
            (Array.isArray(item.filingNeeded) && item.filingNeeded.some(f => f.toLowerCase().includes(q)))
          );
        });
        const hasActiveFilter = searchQuery || serviceLeadPkgFilter !== 'All' || serviceLeadStatusFilter !== 'All';

        return (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">Direct Service Enquiries & Leads</h3>
                  <span className="text-xs bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded-full border border-purple-200">
                    {filteredServiceLeads.length} of {serviceLeadsList.length} Requests
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Inbound requests submitted from the /services pricing cards (SRV-01, SRV-02, SRV-03).
                </p>
              </div>
              <button
                onClick={() => exportToCSV(
                  'taxglobe_service_leads',
                  ['Name', 'Company', 'Service Code', 'Service Name', 'Email', 'Phone', 'Package Fee', 'Status', 'Notes', 'Date'],
                  filteredServiceLeads.map(item => [
                    item.name || '',
                    item.companyName || '',
                    item.serviceCode || '',
                    item.serviceName || '',
                    item.email || '',
                    item.phone || '',
                    item.servicePrice || '',
                    item.status || 'Pending',
                    item.notes || '',
                    item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''
                  ])
                )}
                className="btn-secondary py-2 px-3.5 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by client, service, PAN, company..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="input-field pl-9 py-2 text-xs w-full"
                />
              </div>
              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
                <select
                  value={serviceLeadPkgFilter}
                  onChange={e => setServiceLeadPkgFilter(e.target.value)}
                  className="w-auto bg-white/90 border border-gray-200 rounded-xl pl-8 pr-7 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="All">All Packages</option>
                  {pkgOptions.map(code => (
                    <option key={code} value={code}>{code}</option>
                  ))}
                </select>
              </div>
              <select
                value={serviceLeadStatusFilter}
                onChange={e => setServiceLeadStatusFilter(e.target.value)}
                className="w-auto bg-white/90 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Paid">Paid</option>
                <option value="Closed">Closed</option>
              </select>
              {hasActiveFilter && (
                <button
                  onClick={() => { setSearchQuery(''); setServiceLeadPkgFilter('All'); setServiceLeadStatusFilter('All'); }}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-2.5 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Lead / Company</th>
                  <th className="py-3 px-3">Service Package</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Enquiry Specifications</th>
                  <th className="py-3 px-3">Package Fee</th>
                  <th className="py-3 px-3">Action Status</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredServiceLeads.map(item => (
                    <tr
                      key={item._id}
                      className="hover:bg-purple-50/40 transition-colors cursor-pointer group"
                      onClick={() => setSelectedLead(item)}
                    >
                      {/* Lead / Company */}
                      <td className="py-3 px-3 font-bold text-gray-900">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="group-hover:text-purple-700 transition-colors">{item.name}</span>
                          <span className="text-[9px] bg-purple-100 text-purple-700 font-extrabold px-1.5 py-0.2 rounded uppercase border border-purple-200">
                            Enquiry
                          </span>
                        </div>
                        {item.companyName && (
                          <div className="text-[11px] text-gray-500 font-medium flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3 text-gray-400 shrink-0" />
                            <span className="truncate max-w-[150px]">{item.companyName}</span>
                          </div>
                        )}
                        <div className="text-[10px] text-gray-400 font-mono">ID: {item._id?.slice(-6) || '—'}</div>
                      </td>

                      {/* Service Package */}
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-black bg-purple-100 text-purple-800 border border-purple-200">
                            {item.serviceCode || 'SRV'}
                          </span>
                          <div className="font-bold text-gray-900 text-xs">
                            {item.serviceName || 'Service Package'}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          {item.email && (
                            <div className="flex items-center gap-1 text-gray-600 font-mono text-[11px]">
                              <Mail className="w-3 h-3 text-gray-400 shrink-0" /> {item.email}
                            </div>
                          )}
                          {item.phone && (
                            <div className="flex items-center gap-1 text-gray-500 text-[11px]">
                              <Phone className="w-3 h-3 text-gray-400 shrink-0" /> {item.phone}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Enquiry Specifications */}
                      <td className="py-3 px-3">
                        <div className="space-y-1 text-xs">
                          {item.serviceCode === 'SRV-01' && (
                            <div className="p-1.5 rounded-lg bg-emerald-50/80 border border-emerald-100">
                              <span className="text-[10px] uppercase font-bold text-emerald-800 block">Monthly Cross-Border</span>
                              <span className="font-bold text-emerald-700">{item.monthlyCrossBorderIncome || '—'}</span>
                            </div>
                          )}
                          {item.serviceCode === 'SRV-02' && (
                            <div className="p-1.5 rounded-lg bg-teal-50/80 border border-teal-100 space-y-0.5">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-teal-800 mr-1">PAN:</span>
                                <span className="font-mono font-bold text-gray-900">{item.panNumber || '—'}</span>
                              </div>
                              {Array.isArray(item.filingNeeded) && item.filingNeeded.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {item.filingNeeded.map(f => (
                                    <span key={f} className="text-[9px] bg-teal-100 text-teal-800 font-bold px-1.5 py-0.2 rounded">
                                      {f}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {item.remittanceAmount && (
                                <div className="text-[10px] text-gray-500">
                                  Remittance: <span className="font-semibold text-gray-800">{item.remittanceAmount}</span>
                                </div>
                              )}
                            </div>
                          )}
                          {item.serviceCode === 'SRV-03' && (
                            <div className="p-1.5 rounded-lg bg-purple-50/80 border border-purple-100 space-y-0.5">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-purple-900">
                                  {item.preferredJurisdiction === 'Singapore' ? '🇸🇬 Singapore' : item.preferredJurisdiction === 'Dubai' ? '🇦🇪 Dubai' : '🇺🇸 US'}
                                </span>
                                <span className="text-gray-300">·</span>
                                <span className="text-[10px] font-semibold text-gray-700">{item.businessType}</span>
                              </div>
                              {item.annualTurnover && (
                                <div className="text-[10px] text-gray-500">
                                  Turnover: <span className="font-bold text-purple-700">{item.annualTurnover}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Package Fee */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-black text-sm text-emerald-700">
                          {item.servicePrice || '—'}
                        </div>
                        <span className="text-[10px] text-gray-400 font-medium">+ 18% GST</span>
                      </td>

                      {/* Action Status */}
                      <td className="py-3 px-3 whitespace-nowrap min-w-[150px]" onClick={e => e.stopPropagation()}>
                        <div className="space-y-1.5 min-w-[140px]">
                          <select
                            value={item.status || 'Pending'}
                            onChange={e => handleUpdateLeadStatus(item._id, 'status', e.target.value)}
                            className={`text-[11px] font-bold border rounded-lg px-2 py-1 w-full cursor-pointer ${
                              item.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : item.status === 'Contacted' ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : item.status === 'Closed' ? 'bg-gray-100 text-gray-600 border-gray-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            <option value="Pending">📋 Pending</option>
                            <option value="New">🆕 New</option>
                            <option value="Contacted">📞 Contacted</option>
                            <option value="Paid">💰 Paid</option>
                            <option value="Closed">✅ Closed</option>
                          </select>
                          <input
                            type="text"
                            placeholder="Add notes..."
                            defaultValue={item.notes || ''}
                            onBlur={e => {
                              if (e.target.value !== (item.notes || '')) {
                                handleUpdateLeadStatus(item._id, 'notes', e.target.value);
                              }
                            }}
                            className="text-[10px] w-full border border-gray-200 rounded-lg px-2 py-1 placeholder-gray-300 focus:outline-none focus:border-emerald-400 bg-white"
                          />
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-3 text-gray-400 whitespace-nowrap">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedLead(item)}
                            className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold"
                            title="View full enquiry & client details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Details</span>
                          </button>
                          <button
                            onClick={() => handleDeleteOnboarding(item._id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete enquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {filteredServiceLeads.length === 0 && (
              <div className="text-center py-12 text-gray-400 text-xs">
                {serviceLeadsList.length === 0 ? 'No service enquiries submitted yet.' : 'No service leads match your selected filters.'}
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* STEP 3 ONBOARDING DETAILS MODAL */}
      <AnimatePresence>
        {selectedLead && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelectedLead(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="glass rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-white/80 shadow-2xl relative max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-gray-100 mb-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-1 border border-emerald-200">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    {selectedLead.isServiceEnquiry ? 'Service Enquiry & Callback Request' : 'Step 3: Cross-Border Business & DTAA Mapping'}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedLead.name}</h3>
                  {selectedLead.companyName && (
                    <div className="text-xs font-semibold text-gray-600 flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      <span>{selectedLead.companyName}</span>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-0.5">
                    Submitted on {selectedLead.createdAt ? new Date(selectedLead.createdAt).toLocaleString() : 'Recent'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Lead Profile Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-gray-50/80 rounded-2xl border border-gray-100 mb-5 text-xs">
                <div>
                  <span className="text-[10px] uppercase text-gray-400 font-bold block">Assigned Role</span>
                  <span className="font-bold text-gray-800">
                    {selectedLead.isServiceEnquiry ? (selectedLead.serviceCode || 'Service') : (selectedLead.role || 'User')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-gray-400 font-bold block">Email</span>
                  <span className="font-mono text-[11px] text-gray-700 truncate block" title={selectedLead.email}>
                    {selectedLead.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-gray-400 font-bold block">Phone</span>
                  <span className="font-semibold text-gray-700">{selectedLead.phone || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-gray-400 font-bold block">
                    {selectedLead.isServiceEnquiry ? 'Action Status' : 'OTP Verification'}
                  </span>
                  <span className={`font-bold inline-flex items-center gap-1 ${
                    selectedLead.isServiceEnquiry
                      ? 'text-teal-700 font-bold'
                      : selectedLead.emailVerified
                      ? 'text-emerald-600'
                      : 'text-amber-600'
                  }`}>
                    {selectedLead.isServiceEnquiry ? 'Callback Req 📞' : selectedLead.emailVerified ? 'Verified ✅' : 'Pending ⏳'}
                  </span>
                </div>
              </div>

              {/* SERVICE ENQUIRY VS ONBOARDING STEP 3 BREAKDOWN */}
              {selectedLead.isServiceEnquiry ? (
                <div className="space-y-4">
                  {/* Service Plan & Price Banner */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200 shadow-2xs">
                    <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black bg-emerald-600 text-white px-2.5 py-0.5 rounded-md">
                          {selectedLead.serviceCode}
                        </span>
                        <span className="text-sm font-bold text-gray-900">{selectedLead.serviceName}</span>
                      </div>
                      <span className="text-sm sm:text-base font-black text-emerald-700">
                        Fee: {selectedLead.servicePrice}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Lead submitted via /services page. Team callback and payment collection requested.
                    </p>
                  </div>

                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-600" /> Service-Specific Details
                  </h4>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    {/* Company Name */}
                    <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Company / Entity</span>
                      <span className="text-sm font-bold text-gray-900">{selectedLead.companyName || '—'}</span>
                    </div>

                    {/* SRV-01: Pro SaaS */}
                    {selectedLead.serviceCode === 'SRV-01' && (
                      <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Monthly Cross-Border Income</span>
                        <span className="text-sm font-black text-emerald-700">{selectedLead.monthlyCrossBorderIncome || '—'}</span>
                      </div>
                    )}

                    {/* SRV-02: Filing Kits */}
                    {selectedLead.serviceCode === 'SRV-02' && (
                      <>
                        <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                          <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">PAN Number</span>
                          <span className="text-sm font-mono font-bold text-gray-900">{selectedLead.panNumber || '—'}</span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                          <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Remittance Amount</span>
                          <span className="text-sm font-bold text-emerald-700">{selectedLead.remittanceAmount || '—'}</span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs sm:col-span-2">
                          <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Filing Needed</span>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {(Array.isArray(selectedLead.filingNeeded) && selectedLead.filingNeeded.length > 0
                              ? selectedLead.filingNeeded
                              : ['TRC', 'Form 15CA/CB']
                            ).map(f => (
                              <span key={f} className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-200">
                                ✓ {f}
                              </span>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* SRV-03: HoldCo */}
                    {selectedLead.serviceCode === 'SRV-03' && (
                      <>
                        <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                          <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Business Type</span>
                          <span className="text-sm font-bold text-gray-900">{selectedLead.businessType || '—'}</span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                          <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Preferred Jurisdiction</span>
                          <span className="text-sm font-bold text-purple-700">{selectedLead.preferredJurisdiction || '—'}</span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs sm:col-span-2">
                          <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Annual Turnover</span>
                          <span className="text-sm font-black text-emerald-700">{selectedLead.annualTurnover || '—'}</span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Callback note */}
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                      <Phone className="w-3.5 h-3.5" /> Client Follow-up Instructions:
                    </div>
                    <p>
                      Contact client at <strong>{selectedLead.phone}</strong> or <strong>{selectedLead.email}</strong> within 24 hours to coordinate payment link and statutory onboarding documents.
                    </p>
                  </div>
                </div>
              ) : (
                /* Step 3 Fields Breakdown */
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-emerald-600" /> Step 3 Collected Parameters
                  </h4>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    {/* 1. Country of Residence */}
                    <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                        1. Country of Residence / Registration
                      </span>
                      <div className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                        <span className="text-lg">{getCountryFlag(selectedLead.residenceCountry || selectedLead.country)}</span>
                        <span>{selectedLead.residenceCountry || selectedLead.country || 'India'}</span>
                      </div>
                    </div>

                    {/* 2. Direction of Flow */}
                    <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                        2. Direction of Flow
                      </span>
                      <div className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                        <ArrowLeftRight className="w-4 h-4 text-emerald-600" />
                        <span>{selectedLead.flowDirection || 'I receive money from abroad'}</span>
                      </div>
                    </div>

                    {/* 3. Type of Service / Payment */}
                    <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                        3. Type of Service / Payment
                      </span>
                      <div className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        <span>{selectedLead.serviceType || selectedLead.businessType || 'Software / SaaS'}</span>
                      </div>
                    </div>

                    {/* 4. Primary Currency & Volume */}
                    <div className="p-3.5 rounded-2xl bg-white/70 border border-gray-200/80 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                        4. Primary Currency & Annual Volume
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono font-bold text-xs">
                          {selectedLead.primaryCurrency || 'INR'}
                        </span>
                        <span className="text-sm font-black text-emerald-700">
                          {selectedLead.annualVolume || selectedLead.monthlyBilling || '₹10L - ₹50 Lakhs'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 5. Client Countries (Where are your clients located?) */}
                  <div className="p-4 rounded-2xl bg-white/80 border border-gray-200/80 shadow-2xs space-y-2">
                    <span className="text-[10px] font-bold uppercase text-gray-400 block">
                      5. Where are your clients / payers located?
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(selectedLead.clientCountries) && selectedLead.clientCountries.length > 0
                        ? selectedLead.clientCountries
                        : ['USA']
                      ).map(c => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs shadow-2xs"
                        >
                          <span className="text-base">{getCountryFlag(c)}</span>
                          <span>{c}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* 6. Mapped Corridors & Tracked Treaties */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/90 to-teal-50/70 border border-emerald-200 shadow-inner space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Active DTAA Corridors Generated
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700">Section 90 Relief Eligible</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(selectedLead.mapped_corridors) && selectedLead.mapped_corridors.length > 0
                        ? selectedLead.mapped_corridors
                        : [`${selectedLead.residenceCountry || selectedLead.country || 'India'} -> USA`]
                      ).map(cor => (
                        <span
                          key={cor}
                          className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-white border border-emerald-300 text-emerald-800 shadow-xs"
                        >
                          ⚡ {cor}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-emerald-200/70 text-xs text-emerald-950 font-medium">
                      📌 <strong>Tracked Treaties:</strong>{' '}
                      {(Array.isArray(selectedLead.clientCountries) && selectedLead.clientCountries.length > 0
                        ? selectedLead.clientCountries
                        : ['USA']
                      ).map(c => `${selectedLead.residenceCountry || selectedLead.country || 'India'}-${c} DTAA`).join(', ')}
                    </div>
                  </div>
                </div>
              )}

              {/* Close Button */}
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  className="btn-primary px-6 py-2.5 text-xs sm:text-sm font-semibold"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1B. ANALYTICS TAB (DAILY USER ACQUISITION CHART) */}
      {activeSubTab === 'analytics' && (() => {
        const summary = analyticsData?.summary || {
          todaySignups: 0,
          last7DaysSignups: 0,
          last30DaysSignups: 0,
          todayOnboarding: 0,
          last7DaysOnboarding: 0,
          last30DaysOnboarding: 0,
          todayServiceEnquiries: 0,
          last7DaysServiceEnquiries: 0,
          last30DaysServiceEnquiries: 0,
        };
        const series = analyticsRange === '7d'
          ? (analyticsData?.last7Days || [])
          : (analyticsData?.last30Days || []);

        return (
          <div className="space-y-6">
            {/* Top 3 Signup Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass p-5 rounded-3xl border border-white/80 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">Today Signups</div>
                <div className="text-3xl font-black text-gray-900">{summary.todaySignups}</div>
                <div className="text-[11px] text-gray-500 mt-1">
                  {summary.todayOnboarding} Onboarding · {summary.todayServiceEnquiries} Service Enquiries
                </div>
              </div>

              <div className="glass p-5 rounded-3xl border border-white/80 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">Last 7 Days Signups</div>
                <div className="text-3xl font-black text-gray-900">{summary.last7DaysSignups}</div>
                <div className="text-[11px] text-gray-500 mt-1">
                  {summary.last7DaysOnboarding} Onboarding · {summary.last7DaysServiceEnquiries} Service Enquiries
                </div>
              </div>

              <div className="glass p-5 rounded-3xl border border-white/80 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-purple-700 mb-1">Last 30 Days Signups</div>
                <div className="text-3xl font-black text-gray-900">{summary.last30DaysSignups}</div>
                <div className="text-[11px] text-gray-500 mt-1">
                  {summary.last30DaysOnboarding} Onboarding · {summary.last30DaysServiceEnquiries} Service Enquiries
                </div>
              </div>
            </div>

            {/* Chart Card */}
            <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Daily User Acquisition &amp; Leads</h3>
                  <p className="text-xs text-gray-500">
                    Daily signups, onboarding leads, and service enquiries (IST timezone).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-gray-100 p-1">
                    <button
                      type="button"
                      onClick={() => setAnalyticsRange('7d')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        analyticsRange === '7d' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500'
                      }`}
                    >
                      Last 7 Days
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnalyticsRange('30d')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        analyticsRange === '30d' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500'
                      }`}
                    >
                      Last 30 Days
                    </button>
                  </div>

                  <div className="inline-flex rounded-xl bg-gray-100 p-1">
                    <button
                      type="button"
                      onClick={() => setAnalyticsChartType('bar')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        analyticsChartType === 'bar' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                      }`}
                    >
                      Bar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnalyticsChartType('line')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        analyticsChartType === 'line' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                      }`}
                    >
                      Line
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => exportToCSV(
                      `taxglobe_analytics_${analyticsRange}`,
                      ['Date', 'Signups', 'Onboarding Leads', 'Service Enquiries'],
                      series.map(row => [row.date, row.signups, row.onboardingLeads, row.serviceEnquiries])
                    )}
                    className="btn-secondary py-2 px-3.5 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                </div>
              </div>

              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  {analyticsChartType === 'line' ? (
                    <LineChart data={series} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="signups" name="Signups" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="onboardingLeads" name="Onboarding Leads" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="serviceEnquiries" name="Service Enquiries" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  ) : (
                    <BarChart data={series} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="signups" name="Signups" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="onboardingLeads" name="Onboarding Leads" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="serviceEnquiries" name="Service Enquiries" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 1C. FEEDBACK TAB */}
      {activeSubTab === 'feedback' && (() => {
        const filteredFeedback = feedbackList.filter(item => {
          const matchesRating = feedbackRatingFilter === 'All' || String(item.rating) === feedbackRatingFilter;
          const matchesCategory = feedbackCategoryFilter === 'All' || item.category === feedbackCategoryFilter;
          const q = searchQuery.toLowerCase();
          const matchesSearch =
            !q ||
            item.comment?.toLowerCase().includes(q) ||
            item.name?.toLowerCase().includes(q) ||
            item.pageUrl?.toLowerCase().includes(q);
          return matchesRating && matchesCategory && matchesSearch;
        });

        const avgRating = feedbackList.length
          ? (feedbackList.reduce((acc, f) => acc + Number(f.rating || 0), 0) / feedbackList.length).toFixed(1)
          : '—';

        return (
          <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Customer Feedback ({filteredFeedback.length} of {feedbackList.length})
                </h3>
                <p className="text-xs text-gray-500">
                  Average Rating: <strong className="text-amber-600">{avgRating} / 5</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search feedback..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="input-field pl-9 py-2 text-xs w-48"
                  />
                </div>

                <select
                  value={feedbackRatingFilter}
                  onChange={e => setFeedbackRatingFilter(e.target.value)}
                  className="input-field py-2 text-xs font-semibold w-auto"
                >
                  <option value="All">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>

                <select
                  value={feedbackCategoryFilter}
                  onChange={e => setFeedbackCategoryFilter(e.target.value)}
                  className="input-field py-2 text-xs font-semibold w-auto"
                >
                  <option value="All">All Categories</option>
                  <option value="Bug">Bug</option>
                  <option value="Feature">Feature</option>
                  <option value="UI">UI</option>
                  <option value="Other">Other</option>
                </select>

                <button
                  type="button"
                  onClick={() => exportToCSV(
                    'taxglobe_feedback',
                    ['Name', 'Rating', 'Category', 'Comment', 'Page URL', 'Date'],
                    filteredFeedback.map(f => [
                      f.name || 'Anonymous',
                      f.rating,
                      f.category,
                      f.comment,
                      f.pageUrl || '',
                      f.createdAt ? new Date(f.createdAt).toLocaleString() : '',
                    ])
                  )}
                  className="btn-secondary py-2 px-3.5 text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">User</th>
                    <th className="py-3 px-3">Rating</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Comment</th>
                    <th className="py-3 px-3">Page</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredFeedback.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-400">
                        {feedbackList.length === 0 ? 'No customer feedback submitted yet.' : 'No feedback matches your selected filters.'}
                      </td>
                    </tr>
                  ) : (
                    filteredFeedback.map(item => (
                      <tr key={item._id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-3 px-3 font-semibold text-gray-900 whitespace-nowrap">
                          {item.name || 'Anonymous'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-amber-600 font-bold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {item.rating}/5
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            item.category === 'Bug'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : item.category === 'Feature'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : item.category === 'UI'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-gray-50 text-gray-700 border-gray-200'
                          }`}>
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-gray-700 max-w-sm whitespace-pre-wrap break-words">
                          {item.comment}
                        </td>
                        <td className="py-3 px-3 text-[11px] font-mono text-gray-500 max-w-[160px] truncate" title={item.pageUrl || ''}>
                          {item.pageUrl || '—'}
                        </td>
                        <td className="py-3 px-3 text-gray-400 whitespace-nowrap">
                          {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteFeedback(item._id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete feedback"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* 4B. KYC DOCUMENTS VERIFICATION TAB */}
      {activeSubTab === 'documents' && (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Uploaded KYC Documents ({documentsList.length})</h3>
              <p className="text-xs text-gray-500">
                Strictly PDF / JPG files scanned by magic bytes and stored outside the web root.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">User / Account</th>
                  <th className="py-3 px-3">Doc Type</th>
                  <th className="py-3 px-3">Stored File (UUID)</th>
                  <th className="py-3 px-3">Size</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Review Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {documentsList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No KYC documents uploaded yet.
                    </td>
                  </tr>
                ) : (
                  documentsList.map(doc => (
                    <tr key={doc._id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-gray-900">{doc.userId?.name || 'User'}</div>
                        <div className="text-[11px] font-mono text-gray-500">{doc.userId?.email || '—'}</div>
                      </td>
                      <td className="py-3 px-3 font-bold text-emerald-700">{doc.docType}</td>
                      <td className="py-3 px-3 font-mono text-gray-700">{doc.storedName || '—'}</td>
                      <td className="py-3 px-3 text-gray-500">
                        {doc.sizeBytes ? `${(doc.sizeBytes / 1024).toFixed(1)} KB` : '—'}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          doc.status === 'Verified'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : doc.status === 'Rejected'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {doc.status || 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleVerifyDocument(doc._id, 'Verified')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyDocument(doc._id, 'Rejected')}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. OTP AUDIT TAB */}
      {activeSubTab === 'otps' && (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">OTP Security Audit Logs</h3>
              <p className="text-xs text-gray-500">
                Generated verification OTPs (auto-expire after 5 minutes in MongoDB TTL).
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Email Address</th>
                  <th className="py-3 px-3">Purpose</th>
                  <th className="py-3 px-3">OTP Status</th>
                  <th className="py-3 px-3">Attempts / State</th>
                  <th className="py-3 px-3">Generated At</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {otpList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-gray-400">
                      No active OTP requests right now (OTPs expire in 5 minutes).
                    </td>
                  </tr>
                ) : (
                  otpList.map(item => (
                    <tr key={item._id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-gray-900">{item.email}</td>
                      <td className="py-3 px-3 uppercase font-bold text-[10px] text-gray-600">{item.purpose || 'general'}</td>
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {item.otp || 'PROTECTED'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-gray-500">
                        {item.attempts ?? 0}/3 {item.used ? '· Used' : ''}
                      </td>
                      <td className="py-3 px-3 text-gray-400">
                        {item.createdAt ? new Date(item.createdAt).toLocaleTimeString() : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleDeleteOtp(item._id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Revoke / Delete OTP"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. TREATIES TAB */}
      {activeSubTab === 'treaties' && (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Configured DTAA Treaties ({treatyList.length})</h3>
              <p className="text-xs text-gray-500">Treaty rules stored in MongoDB for withholding tax exemptions.</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search treaties by country or income type..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="input-field pl-9 py-2 text-xs w-64"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {treatyList
              .filter(t => {
                if (!searchQuery) return true;
                const q = searchQuery.toLowerCase();
                const from = (t.from_country || t.from || '').toLowerCase();
                const to = (t.to_country || t.to || '').toLowerCase();
                const income = (t.income_type || t.incomeType || '').toLowerCase();
                const art = (t.article_no || t.article || '').toLowerCase();
                const ref = (t.source_reference || '').toLowerCase();
                return from.includes(q) || to.includes(q) || income.includes(q) || art.includes(q) || ref.includes(q);
              })
              .map(t => {
                const fromCode = (t.from_country || t.from || 'IN').toUpperCase();
                const toCode = (t.to_country || t.to || '').toUpperCase();
                const fromC = getCountryDetails(fromCode);
                const toC = getCountryDetails(toCode);
                const income = t.income_type || t.incomeType || 'Royalty';
                const article = t.article_no || t.article || 'DTAA Clause';
                const wht = t.wht_rate ?? t.treatyRate ?? 0;
                const domestic = t.domestic_rate ?? t.domesticRate ?? 20;
                const savings = Math.max(0, domestic - wht);

                return (
                  <div key={t._id} className="p-4 rounded-2xl bg-white/90 border border-gray-200/80 shadow-sm space-y-3 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
                        <span>{fromC.flag} {fromCode}</span>
                        <span className="text-gray-400 font-normal">➔</span>
                        <span>{toC.flag} {toCode}</span>
                      </div>
                      <span className="text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                        {t.status || 'Active'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-100 text-[11px]">
                        {income}
                      </span>
                      <span className="text-gray-500 font-mono text-[11px] font-semibold bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                        {article}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs pt-2.5 border-t border-gray-100 text-center">
                      <div className="bg-emerald-50/60 p-1.5 rounded-xl border border-emerald-100/60">
                        <span className="text-gray-500 text-[10px] block font-medium">Treaty WHT</span>
                        <span className="font-black text-emerald-700 text-sm">{wht}%</span>
                      </div>
                      <div className="bg-gray-50 p-1.5 rounded-xl border border-gray-100">
                        <span className="text-gray-500 text-[10px] block font-medium">Domestic</span>
                        <span className="font-bold text-gray-600 text-sm">{domestic}%</span>
                      </div>
                      <div className="bg-teal-50/60 p-1.5 rounded-xl border border-teal-100/60">
                        <span className="text-teal-700 text-[10px] block font-medium">Tax Saved</span>
                        <span className="font-black text-teal-800 text-sm">+{savings}%</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px] text-gray-400">
                      <span className="truncate max-w-[170px]" title={t.source_reference || `${fromCode}-${toCode} DTAA`}>
                        {t.source_reference || `${fromCode}-${toCode} DTAA`}
                      </span>
                      <button
                        onClick={() => handleDeleteTreaty(t._id)}
                        className="text-gray-300 hover:text-red-500 transition-colors p-1"
                        title="Delete Treaty"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 6. SIMULATIONS TAB */}
      {activeSubTab === 'simulations' && (() => {
        const simCorridorOptions = Array.from(new Set(
          simulationList.map(s => {
            const fromCode = (s.from || s.inputs?.from_country || s.inputs?.from || 'IN').toUpperCase();
            const toCode = (s.to || s.inputs?.to_country || s.inputs?.to || 'Global').toUpperCase();
            return `${fromCode} -> ${toCode}`;
          })
        )).sort();

        const simIncomeOptions = Array.from(new Set(
          simulationList.map(s => s.incomeType || s.inputs?.income_type || s.structureType || 'Royalty')
        )).sort();

        const filteredSimulations = simulationList.filter(s => {
          const fromCode = (s.from || s.inputs?.from_country || s.inputs?.from || 'IN').toUpperCase();
          const toCode = (s.to || s.inputs?.to_country || s.inputs?.to || 'Global').toUpperCase();
          const corridorKey = `${fromCode} -> ${toCode}`;
          const income = s.incomeType || s.inputs?.income_type || s.structureType || 'Royalty';

          const matchesCorridor = simCorridorFilter === 'All' || corridorKey === simCorridorFilter;
          const matchesIncome = simIncomeFilter === 'All' || income === simIncomeFilter;
          if (!matchesCorridor || !matchesIncome) return false;
          if (!searchQuery) return true;
          const q = searchQuery.toLowerCase();
          return (
            corridorKey.toLowerCase().includes(q) ||
            (s.corridor || '').toLowerCase().includes(q) ||
            income.toLowerCase().includes(q)
          );
        });
        const hasActiveFilter = searchQuery || simCorridorFilter !== 'All' || simIncomeFilter !== 'All';

        return (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  User Structure Simulations <span className="text-xs font-semibold text-gray-400">({filteredSimulations.length} of {simulationList.length})</span>
                </h3>
                <p className="text-xs text-gray-500">HoldCo & cross-border structure calculations executed by users.</p>
              </div>
              <button
                onClick={() => exportToCSV(
                  'taxglobe_simulations',
                  ['From Country', 'To Country', 'Income Type', 'Amount', 'Estimated Savings', 'Date'],
                  filteredSimulations.map(s => {
                    const fromCode = (s.from || s.inputs?.from_country || s.inputs?.from || 'IN').toUpperCase();
                    const toCode = (s.to || s.inputs?.to_country || s.inputs?.to || 'Global').toUpperCase();
                    const income = s.incomeType || s.inputs?.income_type || s.structureType || 'Royalty';
                    const savings = s.savings ?? s.totalSavings ?? s.output?.savings ?? 0;
                    const amount = s.amount ?? s.inputs?.amount ?? s.inputs?.gross_income ?? 0;
                    return [
                      fromCode,
                      toCode,
                      income,
                      amount,
                      savings,
                      s.createdAt ? new Date(s.createdAt).toLocaleDateString() : ''
                    ];
                  })
                )}
                className="btn-secondary py-2 px-3.5 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search simulations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="input-field pl-9 py-2 text-xs w-full"
                />
              </div>
              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
                <select
                  value={simCorridorFilter}
                  onChange={e => setSimCorridorFilter(e.target.value)}
                  className="w-auto bg-white/90 border border-gray-200 rounded-xl pl-8 pr-7 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="All">All Corridors</option>
                  {simCorridorOptions.map(cor => (
                    <option key={cor} value={cor}>{cor}</option>
                  ))}
                </select>
              </div>
              <select
                value={simIncomeFilter}
                onChange={e => setSimIncomeFilter(e.target.value)}
                className="w-auto bg-white/90 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="All">All Income Types</option>
                {simIncomeOptions.map(inc => (
                  <option key={inc} value={inc}>{inc}</option>
                ))}
              </select>
              {hasActiveFilter && (
                <button
                  onClick={() => { setSearchQuery(''); setSimCorridorFilter('All'); setSimIncomeFilter('All'); }}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-2.5 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Corridor</th>
                  <th className="py-3 px-3">Income Type</th>
                  <th className="py-3 px-3">Estimated Savings</th>
                  <th className="py-3 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSimulations.map(s => {
                    const fromCode = (s.from || s.inputs?.from_country || s.inputs?.from || 'IN').toUpperCase();
                    const toCode = (s.to || s.inputs?.to_country || s.inputs?.to || 'Global').toUpperCase();
                    const fromC = getCountryDetails(fromCode);
                    const toC = getCountryDetails(toCode);
                    const income = s.incomeType || s.inputs?.income_type || s.structureType || 'Royalty';
                    const savings = s.savings ?? s.totalSavings ?? s.output?.savings ?? 0;
                    const amount = s.amount ?? s.inputs?.amount ?? s.inputs?.gross_income ?? 0;

                    return (
                      <tr key={s._id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-3 px-3 font-bold text-gray-900">
                          <span className="inline-flex items-center gap-1.5">
                            <span>{fromC.flag} {fromCode}</span>
                            <span className="text-gray-400">➔</span>
                            <span>{toC.flag} {toCode}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-bold text-[11px] border border-blue-100">
                            {income}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-emerald-700 text-sm">
                            {formatCurrency(savings)}
                          </span>
                          {amount > 0 && (
                            <span className="text-[10px] text-gray-400 block font-mono">
                              on {formatCurrency(amount)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-gray-400">
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            {filteredSimulations.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-xs">
                No simulations match your selected filters.
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* ── 7. SERVICES & PRICING MANAGEMENT TAB ── */}
      {activeSubTab === 'services-mgmt' && (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Services & Pricing Management</h3>
              <p className="text-xs text-gray-500">Edit prices here — changes auto-reflect on /services and /pricing pages.</p>
            </div>
            <button
              onClick={() => openServiceModal()}
              className="btn-primary py-2 px-4 text-xs flex items-center gap-2 shadow-sm whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" /> Add New Service
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Code</th>
                  <th className="py-3 px-3">Service Name</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Badge</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {servicesList.map(svc => (
                  <tr key={svc._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <span className="font-mono text-xs font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">
                        {svc.code}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-gray-900">
                      {svc.name}
                      {svc.priceSuffix && <span className="text-[10px] text-gray-400 ml-1 font-normal">{svc.priceSuffix}</span>}
                    </td>
                    <td className="py-3 px-3 font-black text-emerald-700 text-sm">{svc.price}</td>
                    <td className="py-3 px-3">
                      {svc.badge ? (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${svc.badgeColor === 'purple' ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200'}`}>
                          {svc.badge}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${svc.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                        {svc.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openServiceModal(svc)}
                          className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit service"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteService(svc._id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete service"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {servicesList.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-gray-400 text-xs">No services found. Click "Add New Service" to create one.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 8. CORRIDORS MANAGEMENT TAB ── */}
      {activeSubTab === 'corridors-mgmt' && (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">DTAA Corridors Management</h3>
              <p className="text-xs text-gray-500">Manage bilateral corridors with WHT and DTAA rates.</p>
            </div>
            <button
              onClick={() => openCorridorModal()}
              className="btn-primary py-2 px-4 text-xs flex items-center gap-2 shadow-sm whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" /> Add Corridor
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 text-gray-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">From Country</th>
                  <th className="py-3 px-3">To Country</th>
                  <th className="py-3 px-3">WHT Rate</th>
                  <th className="py-3 px-3">DTAA Rate</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Notes</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {corridorsList.map(c => (
                  <tr key={c._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-gray-900">
                      <span className="inline-flex items-center gap-1">
                        <span>{getCountryFlag(c.fromCountry)}</span> {c.fromCountry}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-gray-900">
                      <span className="inline-flex items-center gap-1">
                        <span>{getCountryFlag(c.toCountry)}</span> {c.toCountry}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-black text-red-600">{c.whtRate || '—'}</td>
                    <td className="py-3 px-3 font-black text-emerald-700">{c.dtaaRate || '—'}</td>
                    <td className="py-3 px-3">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${c.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-500 max-w-[120px] truncate">{c.notes || '—'}</td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openCorridorModal(c)}
                          className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit corridor"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCorridor(c._id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete corridor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {corridorsList.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-gray-400 text-xs">No corridors found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 9. CALCULATOR RULES TAB ── */}
      {activeSubTab === 'calc-rules' && (
        <div className="glass rounded-3xl p-6 border border-white/80 shadow-xl space-y-5">
          <div>
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-600" /> Calculator Rules
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              These values are used as defaults in the WHT Calculator. Changes save to DB and reflect on the Calculator page.
            </p>
          </div>

          <form onSubmit={handleSaveCalcRules} className="max-w-lg space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Default WHT Rate (%)</label>
                <input
                  type="number"
                  min={0} max={100}
                  value={calcRules.defaultWhtRate}
                  onChange={e => setCalcRules(r => ({ ...r, defaultWhtRate: Number(e.target.value) }))}
                  className="input-field py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">DTAA Rate (%)</label>
                <input
                  type="number"
                  min={0} max={100}
                  value={calcRules.dtaaRate}
                  onChange={e => setCalcRules(r => ({ ...r, dtaaRate: Number(e.target.value) }))}
                  className="input-field py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">GST Rate (%)</label>
                <input
                  type="number"
                  min={0} max={100}
                  value={calcRules.gstRate}
                  onChange={e => setCalcRules(r => ({ ...r, gstRate: Number(e.target.value) }))}
                  className="input-field py-2.5 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">Internal Notes (optional)</label>
              <textarea
                value={calcRules.notes}
                onChange={e => setCalcRules(r => ({ ...r, notes: e.target.value }))}
                rows={3}
                placeholder="e.g. Updated per CBDT circular 2026-01"
                className="input-field py-2.5 text-sm resize-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <div className="font-bold text-emerald-800">📊 Current Live Values:</div>
              <div>Default WHT: <strong>{calcRules.defaultWhtRate}%</strong> · DTAA Rate: <strong>{calcRules.dtaaRate}%</strong> · GST: <strong>{calcRules.gstRate}%</strong></div>
              <div className="text-emerald-700">These rates are fetched by the Calculator page via <code className="bg-white/70 px-1 rounded">/api/admin/calculator-rules</code>.</div>
            </div>

            <button
              type="submit"
              disabled={savingCalcRules}
              className="btn-primary py-2.5 px-6 text-sm flex items-center gap-2 shadow-md"
            >
              {savingCalcRules ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {savingCalcRules ? 'Saving...' : 'Save Calculator Rules'}
            </button>
          </form>
        </div>
      )}

      {/* ── SERVICE MODAL ── */}
      <AnimatePresence>
        {showServiceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto"
            >
              <button onClick={() => setShowServiceModal(false)} className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{editingService ? 'Edit Service' : 'Add New Service'}</h3>
                  <p className="text-xs text-gray-500">Price changes auto-reflect on /services page</p>
                </div>
              </div>
              <form onSubmit={handleSaveService} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-sm">Service Code *</label>
                    <input type="text" required placeholder="SRV-04" value={serviceForm.code} onChange={e => setServiceForm(f => ({ ...f, code: e.target.value }))} className="input-field py-2 text-sm" disabled={!!editingService} />
                  </div>
                  <div>
                    <label className="label-sm">Sort Order</label>
                    <input type="number" value={serviceForm.sortOrder} onChange={e => setServiceForm(f => ({ ...f, sortOrder: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="label-sm">Service Name *</label>
                  <input type="text" required placeholder="Pro SaaS - Subscription" value={serviceForm.name} onChange={e => setServiceForm(f => ({ ...f, name: e.target.value }))} className="input-field py-2 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-sm">Price *</label>
                    <input type="text" required placeholder="₹4,999" value={serviceForm.price} onChange={e => setServiceForm(f => ({ ...f, price: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                  <div>
                    <label className="label-sm">Price Suffix</label>
                    <input type="text" placeholder="starting" value={serviceForm.priceSuffix} onChange={e => setServiceForm(f => ({ ...f, priceSuffix: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="label-sm">Description</label>
                  <textarea rows={2} value={serviceForm.description} onChange={e => setServiceForm(f => ({ ...f, description: e.target.value }))} className="input-field py-2 text-sm resize-none" />
                </div>
                <div>
                  <label className="label-sm">Features (one per line)</label>
                  <textarea rows={4} placeholder={'DTAA Treaty Checker\nWHT Calculator\n...'} value={serviceForm.features} onChange={e => setServiceForm(f => ({ ...f, features: e.target.value }))} className="input-field py-2 text-sm resize-none font-mono" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-sm">CTA Button Text</label>
                    <input type="text" placeholder="Start Subscription" value={serviceForm.ctaText} onChange={e => setServiceForm(f => ({ ...f, ctaText: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                  <div>
                    <label className="label-sm">Badge Text</label>
                    <input type="text" placeholder="MOST POPULAR" value={serviceForm.badge} onChange={e => setServiceForm(f => ({ ...f, badge: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-sm">Badge Color</label>
                    <select value={serviceForm.badgeColor} onChange={e => setServiceForm(f => ({ ...f, badgeColor: e.target.value }))} className="input-field py-2 text-sm">
                      <option value="emerald">Emerald (Green)</option>
                      <option value="purple">Purple (Premium)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-sm">Status</label>
                    <select value={serviceForm.status} onChange={e => setServiceForm(f => ({ ...f, status: e.target.value }))} className="input-field py-2 text-sm">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setShowServiceModal(false)} className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">Cancel</button>
                  <button type="submit" disabled={savingService} className="btn-primary py-2 px-5 text-xs flex items-center gap-1.5 shadow-sm">
                    {savingService ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Saving...</span></> : <><Save className="w-3.5 h-3.5" /><span>Save Service</span></>}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── CORRIDOR MODAL ── */}
      <AnimatePresence>
        {showCorridorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative"
            >
              <button onClick={() => setShowCorridorModal(false)} className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{editingCorridor ? 'Edit Corridor' : 'Add Corridor'}</h3>
                  <p className="text-xs text-gray-500">Set bilateral WHT and DTAA rates</p>
                </div>
              </div>
              <form onSubmit={handleSaveCorridor} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-sm">From Country *</label>
                    <select required value={corridorForm.fromCountry} onChange={e => setCorridorForm(f => ({ ...f, fromCountry: e.target.value }))} className="input-field py-2 text-sm">
                      <option value="">Select country...</option>
                      {WORLD_COUNTRIES.map(c => (
                        <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label-sm">To Country *</label>
                    <select required value={corridorForm.toCountry} onChange={e => setCorridorForm(f => ({ ...f, toCountry: e.target.value }))} className="input-field py-2 text-sm">
                      <option value="">Select country...</option>
                      {WORLD_COUNTRIES.map(c => (
                        <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-sm">WHT Rate (domestic)</label>
                    <input type="text" placeholder="20%" value={corridorForm.whtRate} onChange={e => setCorridorForm(f => ({ ...f, whtRate: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                  <div>
                    <label className="label-sm">DTAA Rate (treaty)</label>
                    <input type="text" placeholder="15%" value={corridorForm.dtaaRate} onChange={e => setCorridorForm(f => ({ ...f, dtaaRate: e.target.value }))} className="input-field py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="label-sm">Treaty Highlight</label>
                  <input type="text" placeholder="Art. 12 Royalty & FTS cap" value={corridorForm.highlight || ''} onChange={e => setCorridorForm(f => ({ ...f, highlight: e.target.value }))} className="input-field py-2 text-sm" />
                </div>
                <div>
                  <label className="label-sm">Notes</label>
                  <input type="text" placeholder="TRC & Form 10F required" value={corridorForm.notes} onChange={e => setCorridorForm(f => ({ ...f, notes: e.target.value }))} className="input-field py-2 text-sm" />
                </div>
                <div>
                  <label className="label-sm">Status</label>
                  <select value={corridorForm.status} onChange={e => setCorridorForm(f => ({ ...f, status: e.target.value }))} className="input-field py-2 text-sm">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setShowCorridorModal(false)} className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">Cancel</button>
                  <button type="submit" disabled={savingCorridor} className="btn-primary py-2 px-5 text-xs flex items-center gap-1.5 shadow-sm">
                    {savingCorridor ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Saving...</span></> : <><Save className="w-3.5 h-3.5" /><span>Save Corridor</span></>}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADD USER MODAL */}
      <AnimatePresence>
        {showAddUserModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative"
            >
              <button
                onClick={() => setShowAddUserModal(false)}
                className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Add New User</h3>
                  <p className="text-xs text-gray-500">Create an account with assigned privileges.</p>
                </div>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="label-sm">Full Name / Entity Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name or entity name"
                    value={newUserForm.name}
                    onChange={e => setNewUserForm(f => ({ ...f, name: e.target.value }))}
                    className="input-field py-2.5 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="label-sm">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="Enter email address"
                    value={newUserForm.email}
                    onChange={e => setNewUserForm(f => ({ ...f, email: e.target.value }))}
                    className="input-field py-2.5 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="label-sm">Strong Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Min 8 chars, 1 number & 1 symbol"
                    value={newUserForm.password}
                    onChange={e => setNewUserForm(f => ({ ...f, password: e.target.value }))}
                    className="input-field py-2.5 text-xs sm:text-sm"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Must include 8+ characters, 1 number, and 1 symbol (bcrypt hashed).</p>
                </div>

                <div>
                  <label className="label-sm">Role & Privileges *</label>
                  <select
                    value={newUserForm.role}
                    onChange={e => setNewUserForm(f => ({ ...f, role: e.target.value }))}
                    className="input-field py-2.5 text-xs sm:text-sm font-semibold"
                  >
                    <option value="User">User (Default - Standard Access)</option>
                    <option value="Founder">Founder (DTAA & HoldCo Tools)</option>
                    <option value="CA">CA (Chartered Accountant - Advisory Access)</option>
                    <option value="Admin">Admin (Full Access - Central Dashboard & Leads)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowAddUserModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="btn-primary py-2 px-5 text-xs flex items-center gap-1.5 shadow-sm"
                  >
                    {creatingUser ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Creating...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Create User</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
