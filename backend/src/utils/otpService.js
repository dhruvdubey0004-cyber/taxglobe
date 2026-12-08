const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const OTP = require('../models/otp');

function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

async function issueEmailOtp(email, purpose = 'general') {
  const cleanEmail = email.toLowerCase().trim();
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

  const smtpConfigured = Boolean(process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD);

  if (smtpConfigured) {
    const nodemailer = require('nodemailer');
    const transportOpts = (process.env.SMTP_HOST && process.env.SMTP_PORT) ? {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    } : {
      service: 'gmail',
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    };

    const transporter = nodemailer.createTransport(transportOpts);
    const title = purpose === '2fa' ? 'TaxGlobe 2FA Security Verification' : 'TaxGlobe Email Verification';

    await transporter.sendMail({
      from: `"TaxGlobe Security" <${process.env.SMTP_EMAIL}>`,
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
  }

  const isDev = process.env.NODE_ENV !== 'production' && !process.env.VERCEL;
  if (isDev) {
    return { delivered: false, devOtp: otp };
  }

  throw new Error('Email service not configured');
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

module.exports = { issueEmailOtp, verifyAndConsumeOtp };
