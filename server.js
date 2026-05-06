const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_FOOTBALL_KEY;

if (!API_KEY) {
  console.warn('WARNING: API_FOOTBALL_KEY env var is not set. GoalDuel API calls will fail.');
}

// Proxy /api/football/* → https://v3.football.api-sports.io/*
// The API key is injected here server-side so it never reaches the browser.
app.use(
  '/api/football',
  createProxyMiddleware({
    target: 'https://v3.football.api-sports.io',
    changeOrigin: true,
    pathRewrite: { '^/api/football': '' },
    on: {
      proxyReq: (proxyReq) => {
        proxyReq.setHeader('x-apisports-key', API_KEY);
      },
      error: (err, req, res) => {
        console.error('Proxy error:', err.message);
        res.status(502).json({ error: 'API proxy error' });
      },
    },
  })
);

// Serve all static game files
app.use(express.static(path.join(__dirname, 'public')));

// SPA-style fallback: any unknown route serves index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`FutBrain Platform running on http://localhost:${PORT}`);
});
