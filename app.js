const express = require('express');
const compression = require('compression');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;
const DIST = path.join(__dirname, 'dist');
const INDEX = path.join(DIST, 'index.html');

// Verify dist exists on startup
if (!fs.existsSync(INDEX)) {
  console.error('ERROR: dist/index.html not found. Run npm run build first.');
  process.exit(1);
}

// 1. Compression
app.use(compression());

// 2. Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// 3. Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV || 'production', port });
});

// 4. Static assets — 1-year cache for hashed files, no-cache for index.html
app.use(
  express.static(DIST, {
    maxAge: '1y',
    etag: true,
    immutable: true,
    setHeaders(res, filePath) {
      if (path.basename(filePath) === 'index.html') {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    },
  })
);

// 5. SPA fallback
app.get('*', (req, res) => {
  res.sendFile(INDEX);
});

// 6. Listen
app.listen(port, () => {
  console.log(`[tamrakar] NODE_ENV=${process.env.NODE_ENV || 'production'} port=${port}`);
});
