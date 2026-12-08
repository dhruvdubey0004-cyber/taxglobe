import { WORLD_COUNTRIES, normalizeCountryCode, getCountryInfo } from './data/worldCountries';

const RAW_API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';
const API_BASE =
  typeof window !== 'undefined' &&
  window.location.protocol === 'https:' &&
  RAW_API_BASE.startsWith('http://') &&
  !RAW_API_BASE.includes('localhost') &&
  !RAW_API_BASE.includes('127.0.0.1')
    ? RAW_API_BASE.replace(/^http:\/\//, 'https://')
    : RAW_API_BASE;

// Non-obvious Admin Portal route path (#15)
export const ADMIN_ROUTE = import.meta.env.VITE_ADMIN_PATH || 'tg-vault-admin-9x';

// Validation regexes (#2 & #10)
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const AADHAAR_REGEX = /^\d{12}$/;
export const MOBILE_REGEX = /^(\+?\d{1,4}[\s-]?)?([6-9]\d{9}|\d{10,15})$/;
export const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function validateStrongPassword(password) {
  const pwd = String(password || '');
  const checks = {
    minLength: pwd.length >= 8,
    hasNumber: /[0-9]/.test(pwd),
    hasSymbol: /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/;'`~]/.test(pwd),
  };
  return {
    ...checks,
    valid: checks.minLength && checks.hasNumber && checks.hasSymbol,
  };
}

export function sanitizeDisplayText(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript:/gi, '');
}

let cachedCsrfToken = null;

export async function getCsrfToken(forceRefresh = false) {
  if (cachedCsrfToken && !forceRefresh) return cachedCsrfToken;
  try {
    const res = await fetch(`${API_BASE}/api/csrf-token`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.csrfToken) {
      cachedCsrfToken = data.csrfToken;
      return cachedCsrfToken;
    }
    return null;
  } catch {
    return null;
  }
}

async function tryRefreshWebToken() {
  const rt = localStorage.getItem('taxglobe_refresh_token');
  if (!rt) return null;
  try {
    const csrf = await getCsrfToken();
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      },
      body: JSON.stringify({ refreshToken: rt }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.token) {
      localStorage.setItem('taxglobe_token', data.token);
      if (data.refreshToken) localStorage.setItem('taxglobe_refresh_token', data.refreshToken);
      if (data.user) localStorage.setItem('taxglobe_user', JSON.stringify(data.user));
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiFetch(endpoint, options = {}, _retried = false) {
  const method = (options.method || 'GET').toUpperCase();
  const token = localStorage.getItem('taxglobe_token');

  let csrfHeader = {};
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrf = await getCsrfToken();
    if (csrf) csrfHeader = { 'X-CSRF-Token': csrf };
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...csrfHeader,
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ message: `Request failed (${res.status})` }));

    if (res.status === 403 && !_retried && (errBody.code === 'CSRF_INVALID' || errBody.code === 'CSRF_MISMATCH')) {
      cachedCsrfToken = null;
      await getCsrfToken(true);
      return apiFetch(endpoint, options, true);
    }

    if (res.status === 401 && !_retried && endpoint !== '/api/auth/refresh' && endpoint !== '/api/auth/login') {
      const freshToken = await tryRefreshWebToken();
      if (freshToken) {
        return apiFetch(endpoint, options, true);
      }
      localStorage.removeItem('taxglobe_token');
      localStorage.removeItem('taxglobe_refresh_token');
      localStorage.removeItem('taxglobe_user');
    } else if (res.status === 401) {
      localStorage.removeItem('taxglobe_token');
      localStorage.removeItem('taxglobe_refresh_token');
      localStorage.removeItem('taxglobe_user');
    }

    throw new Error(errBody.message || 'Something went wrong. Please try again.');
  }
  return res.json();
}

// #11 Hardened File Upload (PDF / JPG ONLY, max 5MB, blocks .exe/.php/scripts)
export async function uploadSecureDocument(file, docType = 'PAN') {
  if (!file) throw new Error('Please choose a PDF or JPG file.');
  const name = file.name || '';
  if (/\.(exe|php|phtml|js|sh|bat|cmd|msi|dll|html|svg)(\.|$)/i.test(name)) {
    throw new Error('Executable or script files (.exe, .php, .js, etc.) are strictly blocked.');
  }
  if (!/\.(pdf|jpe?g)$/i.test(name)) {
    throw new Error('Only PDF and JPG/JPEG files are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('File size must be 5 MB or less.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('docType', docType);

  const token = localStorage.getItem('taxglobe_token');
  const csrf = await getCsrfToken();

  const res = await fetch(`${API_BASE}/api/documents/upload`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({ message: 'Upload failed' }));
  if (!res.ok) {
    throw new Error(data.message || 'File upload rejected.');
  }
  return data;
}

export const COUNTRIES = WORLD_COUNTRIES;
export { WORLD_COUNTRIES, normalizeCountryCode, getCountryInfo };

export const INCOME_TYPES = [
  { id: 'Royalty', label: 'Royalty (SaaS / IP)' },
  { id: 'FTS', label: 'Fees for Technical Services' },
  { id: 'Dividends', label: 'Dividends' },
  { id: 'Interest', label: 'Interest' },
  { id: 'CapitalGains', label: 'Capital Gains' },
];

export function formatCurrency(n) {
  if (!n && n !== 0) return '—';
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Number(n).toLocaleString('en-IN')}`;
}
