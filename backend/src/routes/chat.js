const express = require('express');
const router = express.Router();
const { validateBody, z } = require('../middleware/security');

const chatSchema = z.object({
  message: z.string().min(1, 'Message is required').max(1500),
  history: z.array(z.object({
    sender: z.string().max(20),
    text: z.string().max(2000),
  })).max(20).optional().default([]),
});

const SYSTEM_PROMPT = `You are TaxGlobe AI, an executive international tax & corporate structuring consultant.

STRICT FORMATTING & STYLE GUIDELINES:
1. NO LATEX OR CODE SYNTAX (CRITICAL):
   - NEVER output LaTeX formulas, LaTeX tags, or equations like "\\[", "\\]", "\\text{}", "\\times", etc.
   - Always write formulas in plain, natural text like:
     Formula: Tax Saving = Gross Amount × (Domestic Rate - Treaty Rate)
   - Write numbers and calculations in standard Indian Rupees (₹ / INR) plain format (e.g., ₹10,00,000 × (20% - 10%) = ₹1,00,000).
   - Always present monetary amounts and savings in Indian Rupees (INR / ₹) unless the user specifically asks for another currency.

2. Executive Structure:
   - Start with a direct, crisp 1-line answer.
   - Use clean, well-spaced bullet points (using • or -).
   - Bold key metrics, articles, and jurisdictions (e.g. **Article 12**, **10% WHT**, **Singapore HoldCo**).
   - Keep paragraphs to 1-2 sentences maximum.

3. Language & Tone:
   - Maintain a highly professional, polished, and polite advisory tone (like a Big 4 international tax firm).
   - Respond in clean professional English (or polite Hinglish if addressed in Hindi/Hinglish).
   - Use standard international terms (e.g., "Withholding Tax (WHT)", "Form 10F", "Tax Residency Certificate (TRC)").`;

function cleanLaTeX(text) {
  if (!text) return '';
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (m, p1) => p1.trim())
    .replace(/\\\(([\s\S]*?)\\\)/g, (m, p1) => p1.trim())
    .replace(/\$\$([\s\S]*?)\$\$/g, (m, p1) => p1.trim())
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\le/g, '≤')
    .replace(/\\ge/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/\\\[|\\\]|\\\(|\\\)/g, '');
}

router.post('/chat', validateBody(chatSchema), async (req, res) => {
  try {
    const { message, history } = req.body;

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        message: 'AI Advisor is temporarily unavailable.'
      });
    }

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-6).map(h => ({
        role: h.sender === 'user' ? 'user' : 'assistant',
        content: h.text
      })),
      { role: 'user', content: message }
    ];

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages,
        temperature: 0.3,
        max_tokens: 650
      })
    });

    if (!response.ok) {
      return res.status(502).json({
        message: 'Something went wrong reaching AI Advisor. Please try again.'
      });
    }

    const data = await response.json();
    const reply = cleanLaTeX(data.choices?.[0]?.message?.content || 'No response generated.');
    res.json({ reply });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
});

module.exports = router;
