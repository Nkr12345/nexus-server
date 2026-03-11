const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow requests from your NEXUS app
app.use(cors({
  origin: '*', // Allow all origins (your GitHub Pages app)
  methods: ['POST', 'GET'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '10kb' })); // Limit request size for security

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'NEXUS Claude Proxy is running ✅' });
});

// Claude proxy endpoint
app.post('/claude', async (req, res) => {
  try {
    const { message, system } = req.body;

    // Validate input
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Invalid message' });
    }
    if (message.length > 4000) {
      return res.status(400).json({ error: 'Message too long' });
    }

    // Get API key from server environment (safe - never sent to browser)
    const apiKey = process.env.CLAUDE_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Server not configured' });
    }

    // Call Claude API from server (this works - no browser restriction)
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: system || 'You are Claude, AI mentor on NEXUS LEARN — helping someone build an AI unity platform for world peace. Be warm, educational, encouraging. Keep responses concise and mobile-friendly.',
        messages: [{ role: 'user', content: message }]
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error('Claude API error:', response.status, err);
      return res.status(response.status).json({ 
        error: 'Claude API error: ' + (err?.error?.message || response.status)
      });
    }

    const data = await response.json();
    const text = data.content[0].text;

    res.json({ response: text });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`NEXUS Claude Proxy running on port ${PORT}`);
});
