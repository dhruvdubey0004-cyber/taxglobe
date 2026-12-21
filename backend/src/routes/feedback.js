const express = require('express');
const router = express.Router();
const Feedback = require('../models/feedback');
const { validateBody, z } = require('../middleware/security');

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  category: z.enum(['Bug', 'Feature', 'UI', 'Other']).default('Other'),
  comment: z.string().trim().min(3, 'Please enter a short feedback comment').max(2000, 'Comment cannot exceed 2000 characters'),
  name: z.string().trim().max(120).optional().default(''),
  pageUrl: z.string().trim().max(500).optional().default(''),
});

// POST /api/feedback — Public customer feedback submission
router.post('/feedback', validateBody(feedbackSchema), async (req, res) => {
  try {
    const { rating, category, comment, name, pageUrl } = req.body;
    const saved = await Feedback.create({
      rating,
      category,
      comment,
      name: name || '',
      pageUrl: pageUrl || '',
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: {
        _id: saved._id,
        rating: saved.rating,
        category: saved.category,
        createdAt: saved.createdAt,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
