const express = require('express');
const router = express.Router();
const { authRateLimiter, validateBody, z } = require('../middleware/security');
const { issueEmailOtp, verifyAndConsumeOtp, OtpDeliveryError } = require('../utils/otpService');

const sendOtpSchema = z.object({
  email: z.string().email('Valid email is required').max(150),
});

const verifyOtpSchema = z.object({
  email: z.string().email('Valid email is required').max(150),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit number'),
});

router.post('/send', authRateLimiter, validateBody(sendOtpSchema), async (req, res) => {
  try {
    await issueEmailOtp(req.body.email, 'general');
    return res.json({
      success: true,
      message: 'OTP sent to your email successfully. Please check your Gmail inbox.',
    });
  } catch (err) {
    if (err instanceof OtpDeliveryError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

router.post('/verify', authRateLimiter, validateBody(verifyOtpSchema), async (req, res) => {
  try {
    const result = await verifyAndConsumeOtp(req.body.email, req.body.otp, { markUsed: false });
    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }
    return res.json({ success: true, message: 'OTP verified successfully' });
  } catch {
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
