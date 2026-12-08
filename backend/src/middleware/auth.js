const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/user');

let ephemeralDevSecret = null;

function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    throw new Error('JWT_SECRET must be configured with a strong secret in production.');
  }
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
  }
  return ephemeralDevSecret;
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

// 20-minute JWT expiry matching the 15-30 min session timeout policy
function signAccessToken(user) {
  return jwt.sign(
    { id: String(user._id) },
    getJwtSecret(),
    { algorithm: 'HS256', expiresIn: '20m' }
  );
}

// Short-lived token exclusively for 2FA verification step (Admin / CA login)
function signTwoFactorToken(user) {
  return jwt.sign(
    { id: String(user._id), purpose: '2fa' },
    getJwtSecret(),
    { algorithm: 'HS256', expiresIn: '5m' }
  );
}

function verifyTwoFactorToken(token) {
  const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  if (!decoded || decoded.purpose !== '2fa' || !decoded.id) {
    throw new Error('Invalid 2FA session');
  }
  return decoded;
}

async function resolveUserFromHeader(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { status: 'missing', user: null };
  }

  const token = authHeader.split(' ')[1];
  if (!token || token === 'undefined' || token === 'null') {
    return { status: 'missing', user: null };
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (!decoded || !decoded.id || decoded.purpose === '2fa') {
      return { status: 'invalid', user: null };
    }

    const dbUser = await User.findById(decoded.id).select('_id name email role mapped_corridors');
    if (!dbUser) {
      return { status: 'invalid', user: null };
    }

    return {
      status: 'ok',
      user: {
        id: String(dbUser._id),
        _id: dbUser._id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        mapped_corridors: dbUser.mapped_corridors || [],
      },
    };
  } catch {
    return { status: 'invalid', user: null };
  }
}

async function optionalAuth(req, res, next) {
  try {
    const result = await resolveUserFromHeader(req);
    req.user = result.status === 'ok' ? result.user : null;
    next();
  } catch {
    req.user = null;
    next();
  }
}

async function requireAuth(req, res, next) {
  try {
    const result = await resolveUserFromHeader(req);
    if (result.status !== 'ok' || !result.user) {
      return res.status(401).json({ success: false, message: 'Authentication required. Session expired or invalid.' });
    }
    req.user = result.user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Authentication failed.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required' });
  }
  next();
}

// #15 Admin Panel IP Protection: enforces ADMIN_ALLOWED_IPS when configured
function requireAdminIP(req, res, next) {
  const configured = (process.env.ADMIN_ALLOWED_IPS || '')
    .split(',')
    .map(ip => ip.trim())
    .filter(Boolean);

  if (configured.length === 0) {
    return next();
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const clientIp = (
    (typeof forwardedFor === 'string' ? forwardedFor.split(',')[0].trim() : '') ||
    req.ip ||
    req.socket?.remoteAddress ||
    ''
  ).replace(/^::ffff:/, '');

  const normalizedAllowed = configured.map(ip => ip.replace(/^::ffff:/, ''));
  const isLoopback = clientIp === '127.0.0.1' || clientIp === '::1';

  if (normalizedAllowed.includes(clientIp) || (process.env.NODE_ENV !== 'production' && isLoopback)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'Access denied: IP address not authorized for Admin portal.',
  });
}

function requireSelfOrAdmin(paramKey = 'userId') {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (req.user.role === 'Admin') {
      return next();
    }
    const targetId = req.params[paramKey];
    if (!targetId || String(req.user.id) !== String(targetId)) {
      return res.status(403).json({ success: false, message: 'Forbidden: cannot access another user resource' });
    }
    next();
  };
}

optionalAuth.requireAuth = requireAuth;
optionalAuth.requireAdmin = requireAdmin;
optionalAuth.requireAdminIP = requireAdminIP;
optionalAuth.requireSelfOrAdmin = requireSelfOrAdmin;
optionalAuth.getJwtSecret = getJwtSecret;
optionalAuth.signAccessToken = signAccessToken;
optionalAuth.signTwoFactorToken = signTwoFactorToken;
optionalAuth.verifyTwoFactorToken = verifyTwoFactorToken;
optionalAuth.hashToken = hashToken;

module.exports = optionalAuth;
