const express = require('express');
const { Post } = require('../db');
const { requireAuthApi } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuthApi, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim())
      return res.status(400).json({ error: 'Content cannot be empty' });
    if (content.length > 500)
      return res.status(400).json({ error: 'Post too long (max 500 characters)' });

    await Post.create({ userId: req.user.userId, content: content.trim() });
    return res.json({ status: 'ok', message: 'Shoutout posted!' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
