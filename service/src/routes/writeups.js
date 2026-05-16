const express = require('express');
const { requireAuthApi } = require('../middleware/auth');

const router = express.Router();

router.post('/import', requireAuthApi, async (req, res) => {
  const source_url = req.body.source_url;
  if (!source_url)
    return res.status(400).json({ error: 'source_url is required' });

  try {
    // VULNERABILITY: user-supplied URL is fetched without validation
    const response = await fetch(source_url, {
      signal: AbortSignal.timeout(5000),
    });
    const text = await response.text();
    return res.json({
      url: source_url,
      status: response.status,
      preview: text.substring(0, 1000),
    });
  } catch (err) {
    return res.status(400).json({ error: `Failed to fetch: ${err.message}` });
  }
});

module.exports = router;
