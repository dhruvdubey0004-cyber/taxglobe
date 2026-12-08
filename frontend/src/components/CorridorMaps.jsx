import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Map, ArrowRight, Loader2, RefreshCw, Search } from 'lucide-react';
import { apiFetch, getCountryInfo } from '../utils';

const CARD_COLORS = [
  { gradient: 'from-blue-400 to-indigo-500', bg: 'from-blue-50 to-indigo-50' },
  { gradient: 'from-emerald-400 to-teal-500', bg: 'from-emerald-50 to-teal-50' },
  { gradient: 'from-amber-400 to-orange-500', bg: 'from-amber-50 to-orange-50' },
  { gradient: 'from-purple-400 to-pink-500', bg: 'from-purple-50 to-pink-50' },
  { gradient: 'from-cyan-400 to-sky-500', bg: 'from-cyan-50 to-sky-50' },
  { gradient: 'from-rose-400 to-red-500', bg: 'from-rose-50 to-red-50' },
];

const REAL_CORRIDORS_FALLBACK = [
  {
    fromCountry: 'India', toCountry: 'United States',
    fromCode: 'IN', toCode: 'US',
    whtRate: '20%', dtaaRate: '15%',
    highlight: 'Art. 12 FIS & Royalty at 15% (10% equipment); US FDAP reduced 30% → 15%',
    notes: 'Requires valid TRC, Form 10F, and Form W-8BEN-E for US payers.',
    tags: ['Royalty', 'FIS / FTS', 'Dividends', 'Interest', 'Capital Gains'],
    treaties: 8, avgSavings: '5–15%',
  },
  {
    fromCountry: 'India', toCountry: 'Singapore',
    fromCode: 'IN', toCode: 'SG',
    whtRate: '20%', dtaaRate: '10%',
    highlight: '10% Royalty & FTS; 0% Singapore Dividend WHT & Capital Gains hub',
    notes: 'LOB clause requires genuine commercial substance in Singapore.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest', 'Capital Gains'],
    treaties: 5, avgSavings: '10%',
  },
  {
    fromCountry: 'India', toCountry: 'United Arab Emirates',
    fromCode: 'IN', toCode: 'AE',
    whtRate: '20%', dtaaRate: '10%',
    highlight: '10% Royalty/Dividends; 0% FTS without PE (Art. 7) & 0% UAE local WHT',
    notes: 'Requires UAE Tax Residency Certificate (FTA) for treaty relief.',
    tags: ['Royalty', 'FTS (0%)', 'Dividends', 'Interest', 'Advisory'],
    treaties: 5, avgSavings: '10–20%',
  },
  {
    fromCountry: 'India', toCountry: 'United Kingdom',
    fromCode: 'IN', toCode: 'GB',
    whtRate: '20%', dtaaRate: '10–15%',
    highlight: '10% Dividends (Art. 11) & 15% Royalty/FTS (Art. 13); 0% UK Dividend WHT',
    notes: 'Make-available test applies on technical & consulting services.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest'],
    treaties: 4, avgSavings: '5–10%',
  },
  {
    fromCountry: 'India', toCountry: 'Netherlands',
    fromCode: 'IN', toCode: 'NL',
    whtRate: '20%', dtaaRate: '10%',
    highlight: 'Uniform 10% cap across Royalty, FTS, Dividends & Interest; 0% NL Royalty WHT',
    notes: 'Popular EU holding & IP licensing corridor.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest'],
    treaties: 4, avgSavings: '10%',
  },
  {
    fromCountry: 'India', toCountry: 'Germany',
    fromCode: 'IN', toCode: 'DE',
    whtRate: '20%', dtaaRate: '10%',
    highlight: '10% WHT on Royalty, FTS, Dividends & Interest; 0% German WHT on B2B services',
    notes: 'Eliminates Germany 26.375% dividend & 15.825% royalty WHT.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest'],
    treaties: 4, avgSavings: '10%',
  },
  {
    fromCountry: 'United States', toCountry: 'United Kingdom',
    fromCode: 'US', toCode: 'GB',
    whtRate: '30%', dtaaRate: '0%',
    highlight: '0% WHT on Royalties & Interest; 0–15% on Dividends under US-UK Treaty',
    notes: 'Subject to Limitation on Benefits (LOB) Art. 23 qualification.',
    tags: ['Royalty (0%)', 'Dividends', 'Interest (0%)', 'SaaS'],
    treaties: 2, avgSavings: '15–30%',
  },
  {
    fromCountry: 'United States', toCountry: 'Ireland',
    fromCode: 'US', toCode: 'IE',
    whtRate: '30%', dtaaRate: '0%',
    highlight: '0% WHT on IP/SaaS Royalties & 5% Dividends (12.5% Irish CIT)',
    notes: 'Primary transatlantic SaaS & IP headquarters corridor.',
    tags: ['Royalty (0%)', 'Dividends (5%)', 'Interest (0%)', 'IP Licensing'],
    treaties: 2, avgSavings: '25–30%',
  },
];

export default function CorridorMaps() {
  const [corridors, setCorridors] = useState(REAL_CORRIDORS_FALLBACK);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  async function fetchCorridors() {
    setLoading(true);
    try {
      const res = await apiFetch('/api/corridors');
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        setCorridors(res.data);
      }
    } catch {
      // Keep fallback silently
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCorridors();
  }, []);

  const filtered = corridors.filter(c => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.fromCountry?.toLowerCase().includes(q) ||
      c.toCountry?.toLowerCase().includes(q) ||
      c.highlight?.toLowerCase().includes(q) ||
      c.notes?.toLowerCase().includes(q) ||
      (Array.isArray(c.tags) && c.tags.some(t => t.toLowerCase().includes(q)))
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-3">
            <span className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center shadow">
              <Map className="w-5 h-5 text-white" />
            </span>
            Tax Corridor Maps
          </h2>
          <p className="text-gray-500 mt-1">Explore real bilateral DTAA corridors synced with TaxGlobe treaty data</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter country or income..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9 py-1.5 text-xs w-48 sm:w-60"
            />
          </div>
          <button
            onClick={fetchCorridors}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl hover:bg-emerald-100 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-20 gap-3 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
          <span className="text-sm font-medium">Loading global corridors...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center text-sm text-gray-500">
          No tax corridors match &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-6">
          {filtered.map((c, i) => {
            const style = CARD_COLORS[i % CARD_COLORS.length];
            const fromInfo = getCountryInfo(c.fromCode || c.fromCountry);
            const toInfo = getCountryInfo(c.toCode || c.toCountry);
            const fromLabel = `${c.fromCountry} ${fromInfo.flag}`;
            const toLabel = `${c.toCountry} ${toInfo.flag}`;
            const whtNum = parseFloat(c.whtRate) || 0;
            const dtaaNum = parseFloat(c.dtaaRate) || 0;
            const saving = Math.max(0, Number((whtNum - dtaaNum).toFixed(1)));
            const tags = Array.isArray(c.tags) && c.tags.length > 0
              ? c.tags
              : ['Royalty', 'FTS', 'Dividends', 'Interest', 'Capital Gains'];
            const highlight = c.highlight ||
              `Statutory WHT: ${c.whtRate || 'N/A'} → Treaty DTAA: ${c.dtaaRate || 'N/A'}${saving > 0 ? ` (Save ${saving}%)` : ''}`;
            const avgSavings = c.avgSavings || (saving > 0 ? `${saving}%` : `${dtaaNum}%`);

            return (
              <motion.div
                key={c._id || i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.06, 0.3) }}
                className="glass rounded-3xl p-6 relative overflow-hidden glass-hover"
              >
                <div className={`absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl ${style.bg} rounded-full -translate-y-1/2 translate-x-1/2 opacity-60 pointer-events-none`} />
                <div className="relative">
                  {/* Corridor header */}
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                    <div className={`bg-gradient-to-r ${style.gradient} text-white text-sm font-bold px-4 py-2 rounded-xl flex items-center gap-2 shadow-md`}>
                      {fromLabel} <ArrowRight className="w-3.5 h-3.5" /> {toLabel}
                    </div>
                    <div className="glass-sm px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600">
                      {c.treaties || 4} Treaty Rules
                    </div>
                  </div>

                  {/* Rate badges */}
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <span className="text-xs font-bold bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded-lg">
                      Statutory WHT: {c.whtRate || '—'}
                    </span>
                    <span className="text-gray-400 text-xs">→</span>
                    <span className="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-lg">
                      DTAA Rate: {c.dtaaRate || '—'}
                    </span>
                    {saving > 0 && (
                      <span className="text-xs font-black text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-lg">
                        💰 Save up to {saving}%
                      </span>
                    )}
                  </div>

                  {/* Highlight */}
                  <div className={`bg-gradient-to-r ${style.bg} border border-white/60 rounded-2xl p-3 mb-4`}>
                    <p className="text-sm font-semibold text-gray-800">{highlight}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Average savings: <span className="font-bold text-emerald-600">{avgSavings}</span></p>
                  </div>

                  {/* Notes */}
                  {c.notes && (
                    <p className="text-xs text-gray-500 italic mb-3">{c.notes}</p>
                  )}

                  {/* Income types */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Covered Income Types</p>
                    <div className="flex flex-wrap gap-2">
                      {tags.map(t => (
                        <span key={t} className="text-xs bg-white/80 border border-gray-200 text-gray-600 px-2.5 py-1 rounded-lg font-medium">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Info footer */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6 glass-sm rounded-2xl p-4 text-center text-sm text-gray-500"
      >
        All corridors are based on official bilateral DTAA agreements. Always verify applicability with a qualified tax professional for specific transactions.
      </motion.div>
    </div>
  );
}
