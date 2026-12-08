const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');

const PASSWORD_LIKE_KEYS = new Set([
  'password', 'newPassword', 'currentPassword',
  'otpCode', 'otp', 'token', 'refreshToken', 'twoFactorToken', 'signature'
]);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Input Validation Patterns (#2 & #10)
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const AADHAAR_REGEX = /^\d{12}$/;
const MOBILE_REGEX = /^(\+?\d{1,4}[\s-]?)?([6-9]\d{9}|\d{10,15})$/;
const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

// #2 Strong Password Policy: Min 8 chars + at least 1 number + at least 1 symbol
const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password cannot exceed 128 characters')
  .regex(/[0-9]/, 'Password must contain at least one number (0-9)')
  .regex(/[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/;'`~]/, 'Password must contain at least one symbol (!@#$%^&* etc.)');

function cleanString(str, skipTagStrip = false) {
  let out = str.replace(/\0/g, '').trim();
  if (!skipTagStrip) {
    out = out
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/javascript:/gi, '');
  }
  return out;
}

function sanitizeValue(val, key = '') {
  if (typeof val === 'string') {
    return cleanString(val, PASSWORD_LIKE_KEYS.has(key));
  }
  if (Array.isArray(val)) {
    return val.map(item => sanitizeValue(item, key));
  }
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    const cleanObj = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('$') || k.includes('.') || FORBIDDEN_KEYS.has(k)) {
        continue;
      }
      cleanObj[k] = sanitizeValue(v, k);
    }
    return cleanObj;
  }
  return val;
}

function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues?.[0];
      const msg = firstIssue
        ? `${firstIssue.path?.length ? `${firstIssue.path.join('.')}: ` : ''}${firstIssue.message}`
        : 'Invalid input provided';
      return res.status(400).json({ success: false, message: msg });
    }
    req.body = result.data;
    next();
  };
}

// ── #6 CSRF Protection (HMAC-signed token + optional double-submit cookie verification) ──
let ephemeralCsrfSecret = null;

function getCsrfSecret() {
  const base = process.env.CSRF_SECRET || process.env.JWT_SECRET;
  if (base && base.length >= 16) {
    return crypto.createHash('sha256').update(`${base}:taxglobe_csrf`).digest('hex');
  }
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    throw new Error('CSRF_SECRET or JWT_SECRET must be set in production.');
  }
  if (!ephemeralCsrfSecret) {
    ephemeralCsrfSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralCsrfSecret;
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

function createCsrfToken() {
  const nonce = crypto.randomBytes(16).toString('hex');
  const issuedAt = Date.now().toString();
  const sig = crypto
    .createHmac('sha256', getCsrfSecret())
    .update(`${nonce}.${issuedAt}`)
    .digest('hex');
  return `${nonce}.${issuedAt}.${sig}`;
}

function isValidCsrfToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [nonce, issuedAtStr, incomingSig] = parts;
  const issuedAt = Number(issuedAtStr);
  if (!nonce || !Number.isFinite(issuedAt)) return false;

  if (Date.now() - issuedAt > 4 * 60 * 60 * 1000) return false;

  const expectedSig = crypto
    .createHmac('sha256', getCsrfSecret())
    .update(`${nonce}.${issuedAtStr}`)
    .digest('hex');

  const a = Buffer.from(incomingSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function issueCsrfToken(req, res) {
  const csrfToken = createCsrfToken();
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  res.cookie('taxglobe_csrf', csrfToken, {
    httpOnly: false,
    sameSite: isHttps ? 'none' : 'lax',
    secure: Boolean(isHttps),
    maxAge: 4 * 60 * 60 * 1000,
    path: '/',
  });
  res.json({ success: true, csrfToken });
}

function verifyCsrfToken(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const headerToken = req.headers['x-csrf-token'];
  if (!isValidCsrfToken(headerToken)) {
    return res.status(403).json({
      success: false,
      code: 'CSRF_INVALID',
      message: 'Invalid or missing CSRF security token. Please refresh and try again.',
    });
  }

  const cookies = parseCookies(req.headers.cookie);
  if (cookies.taxglobe_csrf) {
    const a = Buffer.from(String(cookies.taxglobe_csrf), 'utf8');
    const b = Buffer.from(String(headerToken), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_MISMATCH',
        message: 'CSRF security token mismatch.',
      });
    }
  }

  next();
}

// #7 Rate Limiting: 5 req/min per IP on login, register, password reset, and OTP routes
const authRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts from this IP. Please wait 1 minute and try again.',
  },
});

const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down.',
  },
});

function parsePriceInr(priceStr) {
  if (typeof priceStr === 'number') return Number.isFinite(priceStr) ? priceStr : 0;
  const digits = String(priceStr || '').replace(/[^0-9.]/g, '');
  const num = Number(digits);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

module.exports = {
  sanitizeInput,
  validateBody,
  issueCsrfToken,
  verifyCsrfToken,
  authRateLimiter,
  apiRateLimiter,
  parsePriceInr,
  strongPasswordSchema,
  PAN_REGEX,
  AADHAAR_REGEX,
  MOBILE_REGEX,
  GST_REGEX,
  z,
};
