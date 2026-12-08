import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Lock,
  Mail,
  User,
  KeyRound,
  ShieldCheck,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch, validateStrongPassword } from '../utils';

function generateMathChallenge() {
  const a = Math.floor(Math.random() * 9) + 2;
  const b = Math.floor(Math.random() * 9) + 1;
  return { a, b, answer: String(a + b) };
}

export default function AuthModal({ onClose, onLogin, showToast, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot' | '2fa'
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  // Registration email OTP state
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');

  // Failed login attempts + math CAPTCHA (#7)
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [captcha, setCaptcha] = useState(generateMathChallenge);
  const [captchaInput, setCaptchaInput] = useState('');

  // Mandatory 2FA for Admin / CA (#9)
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [twoFactorOtp, setTwoFactorOtp] = useState('');
  const [twoFactorHint, setTwoFactorHint] = useState('');

  // Forgot & Reset Password
  const [forgotStep, setForgotStep] = useState('request'); // 'request' | 'reset'
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [devResetHint, setDevResetHint] = useState('');

  const regPwdCheck = validateStrongPassword(form.password);
  const resetPwdCheck = validateStrongPassword(resetNewPassword);

  const captchaRequired = failedAttempts >= 3;

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setOtpSent(false);
    setOtpVerified(false);
    setOtpCode('');
    setDevOtpHint('');
    if (nextMode === 'forgot') {
      setForgotStep('request');
      setResetEmail(form.email || '');
      setResetToken('');
      setResetNewPassword('');
      setDevResetHint('');
    }
  }

  async function handleSendOtp() {
    if (!form.email.trim()) {
      setError('Please enter a valid email address first.');
      return;
    }
    setOtpLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/otp/send', {
        method: 'POST',
        body: JSON.stringify({ email: form.email.trim().toLowerCase() }),
      });
      setOtpSent(true);
      if (res.devOtp) setDevOtpHint(res.devOtp);
      showToast?.(res.message || 'Verification OTP sent to your email.', 'info');
    } catch (err) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit OTP code sent to your email.');
      return;
    }
    setOtpLoading(true);
    setError('');
    try {
      await apiFetch('/api/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          otp: otpCode.trim(),
        }),
      });
      setOtpVerified(true);
      showToast?.('Email OTP verified!', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');

    if (captchaRequired && captchaInput.trim() !== captcha.answer) {
      setError('Incorrect security verification sum. Please solve the math check below.');
      setCaptcha(generateMathChallenge());
      setCaptchaInput('');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      if (res.requires2FA) {
        setTwoFactorToken(res.twoFactorToken);
        setTwoFactorHint(res.emailHint || form.email);
        setDevOtpHint(res.devOtp || '');
        setTwoFactorOtp('');
        setMode('2fa');
        showToast?.('2FA code sent to your registered email.', 'info');
        return;
      }

      completeSignIn(res);
    } catch (err) {
      const nextCount = failedAttempts + 1;
      setFailedAttempts(nextCount);
      if (nextCount >= 3) {
        setCaptcha(generateMathChallenge());
        setCaptchaInput('');
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify2FA(e) {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(twoFactorOtp.trim())) {
      setError('Enter a valid 6-digit 2FA verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({
          twoFactorToken,
          otpCode: twoFactorOtp.trim(),
        }),
      });
      completeSignIn(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend2FA() {
    if (!twoFactorToken) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/auth/resend-2fa', {
        method: 'POST',
        body: JSON.stringify({ twoFactorToken }),
      });
      if (res.devOtp) setDevOtpHint(res.devOtp);
      showToast?.(res.message || 'New 2FA code dispatched.', 'info');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function completeSignIn(res) {
    localStorage.setItem('taxglobe_token', res.token);
    if (res.refreshToken) {
      localStorage.setItem('taxglobe_refresh_token', res.refreshToken);
    }
    localStorage.setItem('taxglobe_user', JSON.stringify(res.user));
    showToast?.(`Welcome back, ${res.user.name}!`, 'success');
    onLogin(res.user);
    onClose();
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError('');

    if (!regPwdCheck.valid) {
      setError('Password must be at least 8 characters and include a number and a symbol.');
      return;
    }
    if (!otpVerified) {
      setError('Please verify your email address with the 6-digit OTP first.');
      return;
    }

    setLoading(true);
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          otpCode: otpCode.trim(),
        }),
      });
      showToast?.('Account created safely! Please sign in.', 'success');
      switchMode('login');
      setForm(f => ({ ...f, password: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotRequest(e) {
    e.preventDefault();
    setError('');
    if (!resetEmail.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail.trim().toLowerCase() }),
      });
      if (res.devResetToken) {
        setDevResetHint(res.devResetToken);
        setResetToken(res.devResetToken);
      }
      setForgotStep('reset');
      showToast?.(res.message || 'Reset token issued (valid for 15 minutes).', 'info');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setError('');
    if (!resetToken.trim()) {
      setError('Paste the one-time reset token sent to your email.');
      return;
    }
    if (!resetPwdCheck.valid) {
      setError('New password must be at least 8 characters with at least 1 number and 1 symbol.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: resetToken.trim(),
          newPassword: resetNewPassword,
        }),
      });
      showToast?.(res.message || 'Password updated! You can now sign in.', 'success');
      setFailedAttempts(0);
      setForm(f => ({ ...f, email: resetEmail.trim().toLowerCase(), password: '' }));
      switchMode('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 18 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 18 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white max-w-md w-full overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" /> Encrypted Authentication
          </div>
          <h3 className="text-xl font-bold">
            {mode === 'login' && 'Welcome Back'}
            {mode === 'register' && 'Create TaxGlobe Account'}
            {mode === '2fa' && 'Two-Factor Verification'}
            {mode === 'forgot' && 'Reset Your Password'}
          </h3>
          <p className="text-emerald-100 text-xs mt-1">
            {mode === 'login' && 'Protected by 20-minute session timeout, bcrypt, and lockout guard.'}
            {mode === 'register' && 'Email OTP verification and strong password policy enforced.'}
            {mode === '2fa' && `Admin & CA accounts require a 6-digit OTP sent to ${twoFactorHint}.`}
            {mode === 'forgot' && 'Recover access and set a new strong password anytime.'}
          </p>
        </div>

        <div className="p-6">
          {(mode === 'login' || mode === 'register') && (
            <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'login' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'register' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* MODE: 2FA VERIFICATION (#9) */}
          {mode === '2fa' && (
            <form onSubmit={handleVerify2FA} className="space-y-4">
              {devOtpHint && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  Local dev 2FA OTP (SMTP unset): <span className="font-mono font-bold">{devOtpHint}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  6-Digit 2FA Security Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={twoFactorOtp}
                    onChange={e => setTwoFactorOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit code"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-mono tracking-widest"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Verify 2FA &amp; Sign In
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={handleResend2FA}
                  disabled={loading}
                  className="text-emerald-600 font-semibold hover:underline"
                >
                  Resend 2FA code
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-gray-500 hover:text-gray-800"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {/* MODE: FORGOT / RESET PASSWORD */}
          {mode === 'forgot' && (
            <div className="space-y-4">
              {forgotStep === 'request' ? (
                <form onSubmit={handleForgotRequest} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={resetEmail}
                        onChange={e => setResetEmail(e.target.value)}
                        placeholder="Enter email address"
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Send Password Reset Token
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetSubmit} className="space-y-3.5">
                  {devResetHint && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] break-all">
                      Local dev reset token pre-filled (SMTP unset): <span className="font-mono font-bold">{devResetHint}</span>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      One-Time Reset Token (15m TTL)
                    </label>
                    <input
                      type="text"
                      value={resetToken}
                      onChange={e => setResetToken(e.target.value)}
                      placeholder="Paste reset token from email"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      New Strong Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={resetNewPassword}
                        onChange={e => setResetNewPassword(e.target.value)}
                        placeholder="Min 8 chars, 1 number, 1 symbol"
                        required
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <PasswordRulesChecklist check={resetPwdCheck} />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Update Password
                  </button>
                </form>
              )}

              <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-emerald-600 font-semibold hover:underline"
                >
                  Back to Log In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-gray-500 hover:text-gray-800"
                >
                  Create Account
                </button>
              </div>
            </div>
          )}

          {/* MODE: LOGIN */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="Enter email address"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-gray-700">Password</label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    placeholder="Enter password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {captchaRequired && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
                    <span>Security CAPTCHA (Solve to continue)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCaptcha(generateMathChallenge());
                        setCaptchaInput('');
                      }}
                      className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-900"
                    >
                      <RefreshCw className="w-3 h-3" /> New
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1.5 rounded-lg bg-white border border-amber-200 font-mono text-sm font-bold text-gray-900">
                      {captcha.a} + {captcha.b} =
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={captchaInput}
                      onChange={e => setCaptchaInput(e.target.value)}
                      placeholder="Answer"
                      required
                      className="flex-1 px-3 py-1.5 rounded-lg border border-amber-200 focus:border-emerald-500 outline-none text-sm font-mono"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Sign In Securely
              </button>
            </form>
          )}

          {/* MODE: REGISTER (#2 Strong Password Policy, #9 Email OTP, Forgot link) */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter full name"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Work Email + OTP</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={form.email}
                      disabled={otpVerified}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      placeholder="Enter email address"
                      required
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none text-sm disabled:bg-gray-100"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || otpVerified}
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 whitespace-nowrap disabled:opacity-50"
                  >
                    {otpVerified ? 'Verified' : otpLoading ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                  </button>
                </div>
              </div>

              {otpSent && !otpVerified && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  {devOtpHint && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                      Local dev OTP (SMTP unset): <span className="font-mono font-bold">{devOtpHint}</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="flex-1 px-3 py-2 rounded-xl border border-emerald-200 bg-white outline-none text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpLoading}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-700">Strong Password</label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Already registered? Forgot password
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    placeholder="Min 8 chars, number & symbol"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <PasswordRulesChecklist check={regPwdCheck} />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Encrypted Account
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function PasswordRulesChecklist({ check }) {
  const items = [
    { ok: check.minLength, label: '8+ chars' },
    { ok: check.hasNumber, label: '1+ number' },
    { ok: check.hasSymbol, label: '1+ symbol' },
  ];
  return (
    <div className="flex flex-wrap gap-2 mt-1.5">
      {items.map(it => (
        <span
          key={it.label}
          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
            it.ok
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-gray-50 text-gray-500 border-gray-200'
          }`}
        >
          <CheckCircle2 className={`w-3 h-3 ${it.ok ? 'text-emerald-600' : 'text-gray-300'}`} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
