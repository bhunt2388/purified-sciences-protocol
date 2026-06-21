const express = require('express');
const jwt = require('jsonwebtoken');
const { chat } = require('../lib/openai');

const router = express.Router();

/**
 * Decode a Supabase JWT from the Authorization header.
 * Avoids @supabase/supabase-js entirely — no WebSocket dependency.
 */
function authenticateUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.replace('Bearer ', '');
  try {
    const secret = process.env.SUPABASE_JWT_SECRET;
    if (secret) {
      const decoded = jwt.verify(token, secret);
      return { id: decoded.sub, email: decoded.email };
    }
    // Fallback: decode without signature verification
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.sub) return null;
    return { id: decoded.sub, email: decoded.email };
  } catch (err) {
    return null;
  }
}

/**
 * POST /chat
 *
 * Body: { messages: [{role, content}], mode: 'research'|'community', compoundContext: [string] }
 * Headers: Authorization: Bearer <supabase_access_token>
 *
 * Returns: { message: {role, content} }
 */
router.post('/chat', async (req, res) => {
  try {
    const user = authenticateUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized. Valid Supabase JWT required.' });
    }

    const { messages, mode = 'research', compoundContext = [] } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages must be a non-empty array.' });
    }

    for (const msg of messages) {
      if (!msg.role || !msg.content) {
        return res.status(400).json({ error: 'Each message must have role and content.' });
      }
    }

    if (!['research', 'community'].includes(mode)) {
      return res.status(400).json({ error: 'mode must be "research" or "community".' });
    }

    const aiMessage = await chat(messages, mode, compoundContext, null);

    return res.json({ message: { role: aiMessage.role, content: aiMessage.content } });
  } catch (err) {
    console.error('AI chat error:', err);
    return res.status(500).json({ error: 'Internal server error during AI chat.' });
  }
});

module.exports = router;
