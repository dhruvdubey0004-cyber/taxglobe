const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const OTP = require('../models/otp');

class OtpDeliveryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OtpDeliveryError';
    this.status = 503;
  }
}

function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

function buildSmtpTransporter() {
  const email = (process.env.SMTP_EMAIL || '').trim();
  const pass = (process.env.SMTP_PASSWORD || '').replace(/\s+/g, '').trim();
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number((process.env.SMTP_PORT || '').trim());

  if (!email || !pass) return { transporter: null, fromEmail: '' };

  const nodemailer = require('nodemailer');
  const transportOpts = (host && port) ? {
    host,
    port,
    secure: port === 465,
    auth: { user: email, pass },
  } : {
    service: 'gmail',
    auth: { user: email, pass },
  };

  return { transporter: nodemailer.createTransport(transportOpts), fromEmail: email };
}

async function issueEmailOtp(email, purpose = 'general') {
  const cleanEmail = email.toLowerCase().trim();
  const { transporter, fromEmail } = buildSmtpTransporter();

  if (!transporter) {
    throw new OtpDeliveryError(
      'SMTP credentials (SMTP_EMAIL / SMTP_PASSWORD) are not configured on the server.'
    );
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp, 10);

  await OTP.deleteMany({ email: cleanEmail, purpose });

  await new OTP({
    email: cleanEmail,
    otpHash,
    purpose,
    attempts: 0,
    verified: false,
    used: false,
  }).save();

  const title = purpose === '2fa' ? 'TaxGlobe 2FA Security Verification' : 'TaxGlobe Email Verification';
  try {
    await transporter.sendMail({
      from: `"TaxGlobe Security" <${fromEmail}>`,
      to: cleanEmail,
      subject: purpose === '2fa' ? 'Your TaxGlobe 2FA Login Code' : 'Your TaxGlobe Verification OTP',
      html: `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f9fafb; border-radius: 16px; border: 1px solid #e5e7eb;">
          <h2 style="color: #111827; margin-bottom: 8px;">${title}</h2>
          <p style="color: #4b5563; font-size: 14px; line-height: 1.5;">Use the 6-digit verification code below:</p>
          <div style="background: #ecfdf5; border: 2px solid #10b981; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 10px; color: #059669;">${otp}</span>
          </div>
          <p style="color: #6b7280; font-size: 13px;">Valid for <strong>5 minutes</strong> (max 3 attempts, one-time use).</p>
        </div>
      `,
    });
    return { delivered: true };
  } catch (mailErr) {
    await OTP.deleteMany({ email: cleanEmail, purpose }).catch(() => {});
    console.error('⚠️ SMTP OTP send failed:', mailErr.code || mailErr.responseCode, mailErr.message);
    const isAuthErr = mailErr.code === 'EAUTH' || mailErr.responseCode === 535;
    throw new OtpDeliveryError(
      isAuthErr
        ? 'Email delivery failed: Gmail rejected SMTP credentials (535). Generate a new 16-char Google App Password for SMTP_EMAIL and update SMTP_PASSWORD.'
        : 'Email delivery failed: unable to send OTP to your Gmail right now. Please check SMTP configuration.'
    );
  }
}

async function verifyAndConsumeOtp(email, otp, { purpose, markUsed = false } = {}) {
  const cleanEmail = email.toLowerCase().trim();
  const query = { email: cleanEmail, used: false };
  if (purpose) query.purpose = purpose;

  const record = await OTP.findOne(query).sort({ createdAt: -1 });
  if (!record) {
    return { ok: false, status: 400, message: 'Invalid or expired OTP' };
  }
  if (!markUsed && record.verified) {
    return { ok: false, status: 400, message: 'OTP has already been used' };
  }
  if (record.attempts >= 3) {
    await OTP.deleteMany({ email: cleanEmail });
    return { ok: false, status: 429, message: 'Maximum OTP attempts exceeded. Please request a new OTP.' };
  }

  const matches = await bcrypt.compare(String(otp), record.otpHash);
  if (!matches) {
    const nextAttempts = record.attempts + 1;
    if (nextAttempts >= 3) {
      await OTP.deleteMany({ email: cleanEmail });
      return { ok: false, status: 429, message: 'Maximum OTP attempts exceeded. Please request a new OTP.' };
    }
    await OTP.updateOne({ _id: record._id }, { $set: { attempts: nextAttempts } });
    return {
      ok: false,
      status: 400,
      message: `Invalid OTP (${3 - nextAttempts} attempt${3 - nextAttempts === 1 ? '' : 's'} remaining)`,
    };
  }

  if (markUsed) {
    const consumed = await OTP.findOneAndUpdate(
      { _id: record._id, used: false },
      { $set: { used: true, verified: true } },
      { new: true }
    );
    if (!consumed) {
      return { ok: false, status: 400, message: 'OTP already used. Please request a new one.' };
    }
    await OTP.deleteMany({ email: cleanEmail });
  } else {
    await OTP.updateOne({ _id: record._id }, { $set: { verified: true } });
  }

  return { ok: true, record };
}

module.exports = { issueEmailOtp, verifyAndConsumeOtp, buildSmtpTransporter, OtpDeliveryError };
