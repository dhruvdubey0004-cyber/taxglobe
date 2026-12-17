const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const Onboarding = require('../models/onboarding');
const Document = require('../models/document');
const RefreshToken = require('../models/refreshToken');
const PasswordReset = require('../models/passwordReset');
const { CouponUsage } = require('../models/coupon');
const auth = require('../middleware/auth');
const {
  requireAuth,
  signAccessToken,
  signTwoFactorToken,
  verifyTwoFactorToken,
  hashToken,
} = auth;
const {
  authRateLimiter,
  validateBody,
  strongPasswordSchema,
  z,
} = require('../middleware/security');
const { issueEmailOtp, verifyAndConsumeOtp, buildSmtpTransporter, OtpDeliveryError } = require('../utils/otpService');

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid email is required').max(150),
  password: strongPasswordSchema,
  otpCode: z.string().regex(/^\d{6}$/, 'Please verify your email with a valid 6-digit OTP'),
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required').max(150),
  password: z.string().min(1, 'Password is required').max(128),
});

const twoFactorSchema = z.object({
  twoFactorToken: z.string().min(20, '2FA session token required').max(500),
  otpCode: z.string().regex(/^\d{6}$/, 'Enter the 6-digit 2FA verification code'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(20, 'Valid refresh token is required').max(300),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email is required').max(150),
});

const resetPasswordSchema = z.object({
  token: z.string().min(20, 'Valid reset token is required').max(300),
  newPassword: strongPasswordSchema,
});

async function issueAuthTokens(user) {
  const accessToken = signAccessToken(user);
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(rawRefreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  return {
    token: accessToken,
    refreshToken: rawRefreshToken,
    expiresIn: 1200, // 20 minutes
  };
}

function formatUserPayload(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    mapped_corridors: user.mapped_corridors || [],
  };
}

// REGISTER (#2 Strong Password, #3 bcrypt, role ALWAYS 'User', #9 Hashed OTP)
router.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res) => {
  try {
    const cleanEmail = req.body.email.toLowerCase().trim();
    const { name, password, otpCode } = req.body;

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const otpCheck = await verifyAndConsumeOtp(cleanEmail, otpCode, { markUsed: true });
    if (!otpCheck.ok) {
      return res.status(otpCheck.status).json({ message: otpCheck.message });
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashed,
      role: 'User',
      emailVerified: true,
    });

    res.status(201).json({
      message: 'Account created & email verified! Please log in.',
      userId: user._id,
    });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// LOGIN (#7 5-attempt lockout, #9 Mandatory 2FA for Admin/CA, #8 20m JWT + Refresh Token)
router.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res) => {
  try {
    const cleanEmail = req.body.email.toLowerCase().trim();
    const { password } = req.body;

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      const minsLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({
        message: `Account temporarily locked after ${MAX_FAILED_ATTEMPTS} wrong attempts. Try again in ${minsLeft} minute${minsLeft === 1 ? '' : 's'} or use Forgot Password.`,
      });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      const nextFailed = (user.failedLoginAttempts || 0) + 1;
      if (nextFailed >= MAX_FAILED_ATTEMPTS) {
        await User.updateOne(
          { _id: user._id },
          { $set: { failedLoginAttempts: nextFailed, lockUntil: new Date(Date.now() + LOCK_DURATION_MS) } }
        );
        return res.status(423).json({
          message: `Account locked for 15 minutes after ${MAX_FAILED_ATTEMPTS} wrong login attempts.`,
        });
      }
      await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: nextFailed } });
      const remaining = MAX_FAILED_ATTEMPTS - nextFailed;
      return res.status(401).json({
        message: `Invalid email or password (${remaining} attempt${remaining === 1 ? '' : 's'} left before lock)`,
      });
    }

    await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0, lockUntil: null } });

    // #9 Mandatory 2FA for Admin and CA roles
    if (user.role === 'Admin' || user.role === 'CA') {
      await issueEmailOtp(user.email, '2fa');
      const twoFactorToken = signTwoFactorToken(user);
      const maskedEmail = user.email.replace(/^(.{2})(.*)(@.*)$/, (_, a, b, c) => `${a}${'*'.repeat(Math.min(b.length, 6))}${c}`);
      return res.json({
        requires2FA: true,
        twoFactorToken,
        emailHint: maskedEmail,
        message: `2FA required for ${user.role} login. Enter the 6-digit code sent to ${maskedEmail}.`,
      });
    }

    const tokens = await issueAuthTokens(user);
    res.json({
      ...tokens,
      user: formatUserPayload(user),
    });
  } catch (err) {
    if (err instanceof OtpDeliveryError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// VERIFY 2FA (Completes Admin / CA login)
router.post('/verify-2fa', authRateLimiter, validateBody(twoFactorSchema), async (req, res) => {
  try {
    let decoded;
    try {
      decoded = verifyTwoFactorToken(req.body.twoFactorToken);
    } catch {
      return res.status(401).json({ message: '2FA session expired or invalid. Please log in again.' });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User account not found.' });
    }

    const otpCheck = await verifyAndConsumeOtp(user.email, req.body.otpCode, { purpose: '2fa', markUsed: true });
    if (!otpCheck.ok) {
      return res.status(otpCheck.status).json({ message: otpCheck.message });
    }

    const tokens = await issueAuthTokens(user);
    res.json({
      ...tokens,
      user: formatUserPayload(user),
    });
  } catch (err) {
    if (err instanceof OtpDeliveryError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// RESEND 2FA CODE
router.post('/resend-2fa', authRateLimiter, validateBody(z.object({
  twoFactorToken: z.string().min(20).max(500),
})), async (req, res) => {
  try {
    let decoded;
    try {
      decoded = verifyTwoFactorToken(req.body.twoFactorToken);
    } catch {
      return res.status(401).json({ message: '2FA session expired. Please log in again.' });
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(404).json({ message: 'Account not found.' });

    await issueEmailOtp(user.email, '2fa');
    res.json({
      success: true,
      message: 'A new 2FA verification code has been sent to your email.',
    });
  } catch (err) {
    if (err instanceof OtpDeliveryError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// REFRESH ACCESS TOKEN
router.post('/refresh', validateBody(refreshSchema), async (req, res) => {
  try {
    const incomingHash = hashToken(req.body.refreshToken);
    const tokenDoc = await RefreshToken.findOneAndUpdate(
      { tokenHash: incomingHash, revoked: false, expiresAt: { $gt: new Date() } },
      { $set: { revoked: true } },
      { new: false }
    );

    if (!tokenDoc) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }

    const user = await User.findById(tokenDoc.userId).select('-password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found.' });
    }

    const tokens = await issueAuthTokens(user);
    res.json({
      success: true,
      ...tokens,
      user: formatUserPayload(user),
    });
  } catch {
    res.status(401).json({ success: false, message: 'Session could not be refreshed.' });
  }
});

// LOGOUT
router.post('/logout', async (req, res) => {
  try {
    const rt = req.body?.refreshToken;
    if (rt && typeof rt === 'string') {
      await RefreshToken.updateOne({ tokenHash: hashToken(rt) }, { $set: { revoked: true } });
    }
    res.json({ success: true, message: 'Logged out safely.' });
  } catch {
    res.json({ success: true, message: 'Logged out.' });
  }
});

// FORGOT PASSWORD (32-byte CSPRNG token, SHA-256 hashed, 15 min TTL, one-time use)
router.post('/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), async (req, res) => {
  try {
    const cleanEmail = req.body.email.toLowerCase().trim();
    const { transporter, fromEmail } = buildSmtpTransporter();
    if (!transporter) {
      throw new OtpDeliveryError(
        'SMTP credentials (SMTP_EMAIL / SMTP_PASSWORD) are not configured on the server.'
      );
    }

    const user = await User.findOne({ email: cleanEmail }).select('_id email name');

    if (user) {
      await PasswordReset.deleteMany({ userId: user._id });
      const rawToken = crypto.randomBytes(32).toString('hex');
      await PasswordReset.create({
        userId: user._id,
        email: cleanEmail,
        tokenHash: hashToken(rawToken),
        used: false,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });

      try {
        await transporter.sendMail({
          from: `"TaxGlobe Security" <${fromEmail}>`,
          to: cleanEmail,
          subject: 'TaxGlobe Password Reset Token',
          html: `
            <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; padding: 28px; background: #f9fafb; border-radius: 14px; border: 1px solid #e5e7eb;">
              <h2 style="color: #111827;">Reset Your TaxGlobe Password</h2>
              <p style="color: #4b5563; font-size: 14px;">Copy the one-time reset token below into the Reset Password form (valid for 15 minutes):</p>
              <div style="background: #ecfdf5; border: 1px solid #10b981; border-radius: 10px; padding: 14px; font-family: monospace; word-break: break-all; font-size: 13px; color: #065f46; margin: 16px 0;">
                ${rawToken}
              </div>
              <p style="color: #6b7280; font-size: 12px;">If you did not request this reset, ignore this email.</p>
            </div>
          `,
        });
      } catch (mailErr) {
        await PasswordReset.deleteMany({ userId: user._id }).catch(() => {});
        const isAuthErr = mailErr.code === 'EAUTH' || mailErr.responseCode === 535;
        throw new OtpDeliveryError(
          isAuthErr
            ? 'Password reset email failed: Gmail rejected SMTP credentials (535). Update SMTP_EMAIL & Google App Password.'
            : 'Unable to send password reset email right now.'
        );
      }
    }

    res.json({
      success: true,
      message: 'If an account matches that email, a password reset token has been sent to your Gmail inbox (valid for 15 minutes).',
    });
  } catch (err) {
    if (err instanceof OtpDeliveryError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// RESET PASSWORD (enforces Strong Password Policy, unlocks account, revokes active sessions)
router.post('/reset-password', authRateLimiter, validateBody(resetPasswordSchema), async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const tokenHash = hashToken(token);

    const resetRecord = await PasswordReset.findOneAndUpdate(
      { tokenHash, used: false, expiresAt: { $gt: new Date() } },
      { $set: { used: true } },
      { new: true }
    );

    if (!resetRecord) {
      return res.status(400).json({ success: false, message: 'Invalid, used, or expired reset token.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await User.findByIdAndUpdate(resetRecord.userId, {
      $set: { password: hashedPassword, failedLoginAttempts: 0, lockUntil: null },
    });
    await RefreshToken.updateMany({ userId: resetRecord.userId }, { $set: { revoked: true } });
    await PasswordReset.deleteMany({ userId: resetRecord.userId });

    res.json({ success: true, message: 'Password updated successfully! Please sign in with your new password.' });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

// GET CURRENT USER (/api/auth/me)
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const token = signAccessToken(user);
    res.json({
      token,
      user: formatUserPayload(user),
    });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

// #17 SELF-SERVICE ACCOUNT & DATA DELETION
router.delete('/me', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const userEmail = req.user.email;

    await Promise.all([
      Onboarding.deleteMany({ $or: [{ userId }, { email: userEmail }] }),
      Document.deleteMany({ userId }),
      RefreshToken.deleteMany({ userId }),
      PasswordReset.deleteMany({ userId }),
      CouponUsage.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    res.json({
      success: true,
      message: 'Your account and all personal, onboarding, KYC, and document records have been permanently deleted.',
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
