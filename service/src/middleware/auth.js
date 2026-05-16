const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'n0h4ts-hub-dev-secret';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

// For page routes — redirects unauthenticated users to /login
function requireAuth(req, res, next) {
  const token = req.cookies.session;
  if (!token) return res.redirect('/login');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie('session', { path: '/' });
    return res.redirect('/login');
  }
}

// For API routes — returns 401 JSON for unauthenticated requests
function requireAuthApi(req, res, next) {
  const token = req.cookies.session;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie('session', { path: '/' });
    return res.status(401).json({ error: 'Session expired' });
  }
}

// For page routes — populates req.user if authenticated, does not block
function optionalAuth(req, res, next) {
  const token = req.cookies.session;
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch {
      res.clearCookie('session', { path: '/' });
    }
  }
  next();
}

module.exports = { signToken, requireAuth, requireAuthApi, optionalAuth };
