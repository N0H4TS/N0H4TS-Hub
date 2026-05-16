// ── Auth forms ────────────────────────────────────────────────────────────

var loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = document.getElementById('formMsg');
    var res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        username: document.getElementById('username').value,
        password: document.getElementById('password').value,
      }),
    });
    var data = await res.json();
    if (res.ok) {
      window.location.href = '/board';
    } else {
      msg.textContent = data.error;
      msg.className = 'form-msg error';
    }
  });
}

var registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = document.getElementById('formMsg');
    var res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        username: document.getElementById('username').value,
        password: document.getElementById('password').value,
      }),
    });
    var data = await res.json();
    if (res.ok) {
      window.location.href = '/board';
    } else {
      msg.textContent = data.error;
      msg.className = 'form-msg error';
    }
  });
}

// ── Logout ────────────────────────────────────────────────────────────────

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/login';
}

// ── Board — post submission (no page redirect, user must navigate manually) ─

var postContent = document.getElementById('postContent');
if (postContent) {
  postContent.addEventListener('input', function () {
    var counter = document.getElementById('charCount');
    if (counter) counter.textContent = this.value.length + ' / 500';
  });
}

async function submitPost() {
  var content = document.getElementById('postContent').value.trim();
  var msg = document.getElementById('postMsg');
  if (!content) {
    msg.textContent = 'Write something first.';
    msg.className = 'form-msg error';
    return;
  }
  var res = await fetch('/api/board', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ content: content }),
  });
  var data = await res.json();
  if (res.ok) {
    msg.textContent = '✓ ' + data.message;
    msg.className = 'form-msg success';
    document.getElementById('postContent').value = '';
    var counter = document.getElementById('charCount');
    if (counter) counter.textContent = '0 / 500';
  } else {
    msg.textContent = data.error || 'Failed to post.';
    msg.className = 'form-msg error';
  }
}

// ── Write-ups — import form ───────────────────────────────────────────────

var importForm = document.getElementById('importForm');
if (importForm) {
  importForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var url = document.getElementById('sourceUrl').value.trim();
    var msg = document.getElementById('importMsg');
    var box = document.getElementById('previewBox');
    var pre = document.getElementById('previewContent');

    msg.textContent = 'Fetching...';
    msg.className = 'form-msg';

    var res = await fetch('/api/writeups/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ source_url: url }),
    });
    var data = await res.json();

    if (res.ok) {
      msg.textContent = '';
      box.style.display = 'block';
      pre.textContent = data.preview;
    } else {
      msg.textContent = data.error || 'Failed to import.';
      msg.className = 'form-msg error';
      box.style.display = 'none';
    }
  });
}
