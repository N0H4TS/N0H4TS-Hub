# n0h4ts Hub

A 4-level web CTF challenge covering XSS and SSRF, designed to accompany Article 4.2.

## Levels

| Level | Vulnerability | Feature | Difficulty |
|-------|-------------|---------|------------|
| 1 | Reflected XSS | Search (`/search?q=`) | Easy |
| 2 | Stored XSS | Shoutout Board (`/board`) | Easy |
| 3 | DOM XSS | Member Spotlight (`/spotlight#`) | Medium |
| 4 | SSRF | Write-up Importer (`/writeups`) | Hard |

## How the levels connect

All four levels run on the same app at port 9901. Players register once and explore
each feature. The progression mirrors the article's teaching flow.

### Flags

Flags are set via environment variables in `docker-compose.yml` and delivered
to the browser as path-scoped cookies on login:

- `_k1` (Path=/search) → Level 1
- `_k2` (Path=/board) → Level 2
- `_k3` (Path=/spotlight) → Level 3
- Level 4 flag lives in the internal metrics service at `127.0.0.1:8080`

## Vulnerability details

### Level 1 — Reflected XSS
`/search?q=` embeds `req.query.q` directly into the HTML response without escaping.
The `Showing results for: ${q}` line is the injection point.

**Payload:** `<script>alert(document.cookie)</script>`

### Level 2 — Stored XSS
`POST /api/board` stores the message in SQLite. `GET /board` renders all stored
messages with `${p.content}` directly in the HTML (no escaping). Submission returns
`{ status: "ok" }` with no reflection — the XSS only fires when the board is loaded.

**Payload:** `<script>alert(document.cookie)</script>`
**Key teaching moment:** same payload as Level 1, but fires on every page load and
for every visitor — proving server-side persistence.

### Level 3 — DOM XSS
`/spotlight` serves a page whose inline `<script>` does:
```js
display.innerHTML = '<h2>Spotlight: ' + decodeURIComponent(location.hash.slice(1)) + '</h2>';
```
No server request is made when the hash changes. `<script>` tags injected via
`innerHTML` are silently ignored by the browser.

**Payload:** `<img src onerror=alert(document.cookie)>`
**URL:** `/spotlight#<img src onerror=alert(document.cookie)>`

### Level 4 — SSRF
`POST /api/writeups/import` with `source_url=<url>` fetches the URL server-side
with no validation and returns the response body as a preview.

An internal Node.js HTTP server (`internal/server.js`) listens on `127.0.0.1:8080`
(not exposed outside the container). Its `/api/internal/flag` endpoint returns Flag 4.

**Exploit flow:**
1. Confirm SSRF: `source_url=http://127.0.0.1/` → gets Hub's own HTML back
2. Port scan: `source_url=http://127.0.0.1:FUZZ/` via Burp Intruder or ffuf
3. Port 8080 returns a distinct response → fetch `http://127.0.0.1:8080/api/internal/flag`

## Deployment

```bash
make run        # build and start on port 9901
make clean      # tear down
make dist       # create dist-n0h4ts-hub.zip for players
```

## Author

Ivan Tan - Community Team Member
