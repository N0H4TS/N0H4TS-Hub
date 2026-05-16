const express = require('express');
const { Op } = require('sequelize');
const { Post, User } = require('../db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

function layout(title, body, user) {
  const nav = user
    ? `<a href="/search">Search</a>
       <a href="/board">Board</a>
       <a href="/spotlight">Spotlight</a>
       <a href="/writeups">Write-ups</a>
       <span class="nav-user">@${escapeHtml(user.username)}</span>
       <button class="nav-btn" onclick="logout()">Logout</button>`
    : `<a href="/login">Login</a>
       <a href="/register">Register</a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} — n0h4ts Hub</title>
  <link rel="stylesheet" href="/static/css/style.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="brand">n0h4ts<span class="brand-accent">Hub</span></a>
    <div class="nav-links">${nav}</div>
  </nav>
  <main class="container">
    ${body}
  </main>
  <script src="/static/js/app.js"></script>
</body>
</html>`;
}

// Home — redirect based on auth state
router.get('/', optionalAuth, (req, res) => {
  if (req.user) return res.redirect('/board');
  return res.redirect('/login');
});

// Login page
router.get('/login', optionalAuth, (req, res) => {
  if (req.user) return res.redirect('/board');
  const body = `
    <div class="auth-card">
      <h1>Login</h1>
      <form id="loginForm" autocomplete="off">
        <input type="text" id="username" placeholder="Username" required>
        <input type="password" id="password" placeholder="Password" required>
        <button type="submit">Login</button>
        <div id="formMsg" class="form-msg"></div>
      </form>
      <p class="form-footer">No account? <a href="/register">Register here</a></p>
    </div>`;
  return res.send(layout('Login', body, null));
});

// Register page
router.get('/register', optionalAuth, (req, res) => {
  if (req.user) return res.redirect('/board');
  const body = `
    <div class="auth-card">
      <h1>Join n0h4ts Hub</h1>
      <form id="registerForm" autocomplete="off">
        <input type="text" id="username" placeholder="Username (3–20 chars)" required>
        <input type="password" id="password" placeholder="Password (min 6 chars)" required>
        <button type="submit">Register</button>
        <div id="formMsg" class="form-msg"></div>
      </form>
      <p class="form-footer">Already a member? <a href="/login">Login</a></p>
    </div>`;
  return res.send(layout('Register', body, null));
});

// ─── LEVEL 1: Reflected XSS ────────────────────────────────────────────────
// VULNERABILITY: req.query.q is embedded directly into the HTML response
// without sanitisation, allowing injected scripts to execute in the browser.
router.get('/search', requireAuth, async (req, res) => {
  const q = req.query.q || '';

  let resultsHtml = '';
  if (q) {
    const posts = await Post.findAll({
      where: { content: { [Op.like]: `%${q}%` } },
      include: [{ model: User, as: 'author', attributes: ['username'] }],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    resultsHtml = posts.length
      ? posts
          .map(
            (p) => `
          <div class="post-card">
            <span class="post-author">@${escapeHtml(p.author.username)}</span>
            <p class="post-content">${escapeHtml(p.content)}</p>
          </div>`
          )
          .join('')
      : '<p class="muted">No posts matched your search.</p>';
  }

  const body = `
    <h1>Search</h1>
    <form method="GET" action="/search">
      <div class="search-bar">
        <input type="text" name="q" value="${escapeHtml(q)}" placeholder="Search posts and members...">
        <button type="submit">Search</button>
      </div>
    </form>
    ${q ? `<p class="search-label">Showing results for: ${q}</p>` : '<p class="muted">Enter a keyword to search posts.</p>'}
    <div class="results">${resultsHtml}</div>`;

  return res.send(layout('Search', body, req.user));
});

// ─── LEVEL 2: Stored XSS ───────────────────────────────────────────────────
// VULNERABILITY: post content retrieved from the database is embedded directly
// into the HTML response without sanitisation. Any script stored in a post
// executes in the browser of every user who loads this page.
router.get('/board', requireAuth, async (req, res) => {
  const posts = await Post.findAll({
    include: [{ model: User, as: 'author', attributes: ['username'] }],
    order: [['createdAt', 'DESC']],
    limit: 50,
  });

  const postsHtml = posts.length
    ? posts
        .map(
          (p) => `
        <div class="post-card">
          <span class="post-author">@${escapeHtml(p.author.username)}</span>
          <div class="post-content">${p.content}</div>
        </div>`
        )
        .join('')
    : '<p class="muted">No shoutouts yet. Be the first!</p>';

  const body = `
    <h1>Shoutout Board</h1>
    <div class="post-form">
      <textarea id="postContent" placeholder="Post a shoutout to the crew..." rows="3" maxlength="500"></textarea>
      <div class="post-form-footer">
        <span id="charCount" class="muted">0 / 500</span>
        <button onclick="submitPost()">Post</button>
      </div>
      <div id="postMsg" class="form-msg"></div>
    </div>
    <div class="feed" id="postsFeed">
      ${postsHtml}
    </div>`;

  return res.send(layout('Board', body, req.user));
});

// ─── LEVEL 3: DOM XSS ──────────────────────────────────────────────────────
// VULNERABILITY: the inline script uses innerHTML to render a value derived
// from location.hash, allowing injected HTML/JS to execute in the browser.
// Note: <script> tags injected via innerHTML are NOT executed by the browser,
// so the standard payload fails — an event-based payload is required instead.
router.get('/spotlight', requireAuth, async (req, res) => {
  const members = await User.findAll({
    attributes: ['username'],
    order: [['createdAt', 'ASC']],
    limit: 12,
  });

  const memberCards = members
    .map(
      (u) => `
      <div class="member-card" onclick="spotlight('${escapeHtml(u.username)}')">
        <div class="avatar">${escapeHtml(u.username.charAt(0).toUpperCase())}</div>
        <span class="member-name">@${escapeHtml(u.username)}</span>
      </div>`
    )
    .join('');

  const body = `
    <h1>Member Spotlight</h1>
    <p class="muted">Click a member card to spotlight them, or craft the URL hash yourself.</p>
    <div class="members-grid">
      ${memberCards}
    </div>
    <div class="spotlight-box">
      <div id="spotlight-display">
        <p class="muted">No member selected.</p>
      </div>
    </div>
    <script>
      function updateSpotlight() {
        var hash = decodeURIComponent(window.location.hash.substring(1));
        var display = document.getElementById('spotlight-display');
        if (hash) {
          // Renders user-controlled input directly — innerHTML does not execute
          // injected <script> tags, but event-handler attributes on other tags work.
          display.innerHTML = '<h2>&#10022; Spotlight: ' + hash + ' &#10022;</h2>'
                            + '<p class="muted">A valued member of the n0h4ts crew.</p>';
        } else {
          display.innerHTML = '<p class="muted">No member selected.</p>';
        }
      }

      function spotlight(name) {
        window.location.hash = encodeURIComponent(name);
        updateSpotlight();
      }

      window.addEventListener('hashchange', updateSpotlight);
      updateSpotlight();
    </script>`;

  return res.send(layout('Spotlight', body, req.user));
});

// ─── LEVEL 4: SSRF ─────────────────────────────────────────────────────────
router.get('/writeups', requireAuth, (req, res) => {
  const body = `
    <h1>Write-up Importer</h1>
    <p class="muted">
      Share your CTF write-ups with the n0h4ts crew. Paste the URL to your write-up
      hosted on GitHub, your personal blog, or any external platform — the Hub will
      fetch and preview it here.
    </p>
    <form id="importForm">
      <div class="import-bar">
        <input type="text" id="sourceUrl" placeholder="https://github.com/you/ctf-writeup" required>
        <button type="submit">Import</button>
      </div>
      <div id="importMsg" class="form-msg"></div>
    </form>
    <div class="preview-box" id="previewBox" style="display:none">
      <h3>Preview</h3>
      <pre id="previewContent" class="preview-pre"></pre>
    </div>`;

  return res.send(layout('Write-ups', body, req.user));
});

module.exports = router;
