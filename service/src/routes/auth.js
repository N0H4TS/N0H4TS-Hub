const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../db');
const { signToken } = require('../middleware/auth');

const router = express.Router();

const FLAG1 = process.env.FLAG1 || 'n0h4ts{flag1_placeholder}';
const FLAG2 = process.env.FLAG2 || 'n0h4ts{flag2_placeholder}';
const FLAG3 = process.env.FLAG3 || 'n0h4ts{flag3_placeholder}';

function setFlagCookies(res) {
  // Path-scoped: each cookie is only accessible via document.cookie on its respective page.
  // encode: v => v disables Express's default URL-encoding so the flag reads as plain text.
  const opts = (path) => ({ path, httpOnly: false, sameSite: 'lax', encode: v => v });
  res.cookie('_k1', FLAG1, opts('/search'));
  res.cookie('_k2', FLAG2, opts('/board'));
  res.cookie('_k3', FLAG3, opts('/spotlight'));
}

router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Username and password are required' });
    if (username.length < 3 || username.length > 20)
      return res.status(400).json({ error: 'Username must be 3–20 characters' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const existing = await User.findOne({ where: { username } });
    if (existing) return res.status(409).json({ error: 'Username already taken' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, passwordHash: hash });

    const token = signToken({ userId: user.id, username: user.username });
    res.cookie('session', token, { httpOnly: true, sameSite: 'lax', path: '/' });
    setFlagCookies(res);
    return res.status(201).json({ message: 'Account created' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Username and password are required' });

    const user = await User.findOne({ where: { username } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken({ userId: user.id, username: user.username });
    res.cookie('session', token, { httpOnly: true, sameSite: 'lax', path: '/' });
    setFlagCookies(res);
    return res.json({ message: 'Login successful' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('session', { path: '/' });
  res.clearCookie('_k1', { path: '/search' });
  res.clearCookie('_k2', { path: '/board' });
  res.clearCookie('_k3', { path: '/spotlight' });
  return res.json({ message: 'Logged out' });
});

module.exports = router;
