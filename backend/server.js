const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const {
  sanitizeInput,
  issueCsrfToken,
  verifyCsrfToken,
  apiRateLimiter,
} = require('./src/middleware/security');
const authRoutes = require('./src/routes/auth');
const calcRoutes = require('./src/routes/calculator');
const treatyRoutes = require('./src/routes/treaty');
const taxRoute = require('./src/routes/tax');
const simulatorRoutes = require('./src/routes/simulator');
const chatRoutes = require('./src/routes/chat');
const onboardingRoutes = require('./src/routes/onboarding');
const otpRoutes = require('./src/routes/otp');
const adminRoutes = require('./src/routes/admin');
const feedbackRoutes = require('./src/routes/feedback');
const securityFeaturesRoutes = require('./src/routes/securityFeatures');

const app = express();

app.set('trust proxy', 1);

// #1 HTTPS Enforcement in production (Vercel handles SSL; redirect plain HTTP if forwarded)
app.use((req, res, next) => {
  if (
    process.env.NODE_ENV === 'production' &&
    req.headers['x-forwarded-proto'] &&
    req.headers['x-forwarded-proto'] !== 'https'
  ) {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  next();
});

// Security headers + HSTS (SSL enforcement)
app.use(helmet({
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// Strict CORS whitelist (whitelisted web origins + native/no-Origin clients; allows *.vercel.app if configured)
const envOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://taxglobe-oowe.vercel.app',
  'https://taxglobeindia.cv',
  'https://www.taxglobeindia.cv',
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.trim()] : []),
  ...envOrigins,
]);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS policy'));
  },
  credentials: true,
}));

// Body limit + global XSS/NoSQL injection sanitization
app.use(express.json({ limit: '100kb' }));
app.use(sanitizeInput);
app.use('/api', apiRateLimiter);

// Mongoose fail-fast when DB disconnected (NoSQL operator injection is blocked globally via sanitizeInput + Zod schemas)
mongoose.set('bufferCommands', false);

let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('Database URI missing');
  }

  if (!cached.promise) {
    const opts = {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 10000,
    };
    cached.promise = mongoose.connect(uri, opts).then((m) => {
      console.log('MongoDB Connected successfully');
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

// #6 CSRF Token endpoint
app.get('/api/csrf-token', issueCsrfToken);

app.get('/', (req, res) => {
  res.json({ message: 'TaxGlobe API Running', status: 'OK' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

app.use(async (req, res, next) => {
  if (req.path === '/' || req.path === '/api/health' || req.path === '/api/csrf-token') {
    return next();
  }
  try {
    await connectDB();
    next();
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.',
    });
  }
});

// #6 Enforce CSRF token on all state-changing /api requests
app.use('/api', verifyCsrfToken);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', calcRoutes);
app.use('/api', taxRoute);
app.use('/api', treatyRoutes);
app.use('/api/structure', simulatorRoutes);
app.use('/api', chatRoutes);
app.use('/api', onboardingRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', feedbackRoutes);
app.use('/api', securityFeaturesRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Resource not found' });
});

// #13 Generic Error Handler — never leak DB errors or stack traces
app.use((err, req, res, next) => {
  const status = err.status || (err.message?.includes('CORS') ? 403 : 500);
  res.status(status).json({
    success: false,
    message: status === 403 ? 'Access forbidden.' : 'Something went wrong. Please try again later.',
  });
});

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
