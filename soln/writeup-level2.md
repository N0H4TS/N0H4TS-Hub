# Level 2 — Stored XSS

## Vulnerability

`POST /api/board` stores the message content in SQLite without any sanitisation.
`GET /board` renders all stored messages by embedding `p.content` directly into
the HTML response:

```js
`<div class="post-content">${p.content}</div>`
```

The POST endpoint returns `{ status: "ok" }` — no reflection, no redirect.
The injected payload only executes when the board page is loaded via GET.

## Exploit

1. Log in. The server sets `_k2=n0h4ts{...}` (Path=/board) on the response.

2. Navigate to `/board` and submit the payload in the shoutout box:

   ```html
   <script>alert(document.cookie)</script>
   ```

3. The UI shows "✓ Shoutout posted!" — nothing else happens yet.

4. **Refresh the page** (or navigate away and back). The board GETs all stored
   posts and renders them — the stored `<script>` executes and the `_k2` cookie
   (containing the flag) appears in the alert.

5. Open a second browser, register a different account, and visit `/board`.
   The same alert fires — confirming the payload is stored server-side and
   affects every visitor.

## Flag

```
n0h4ts{st0r3d_xss_sh0ut0ut_b04rd_p3rs1st3d}
```

## Key difference from Level 1

The payload is identical (`alert(document.cookie)`), but the behaviour is
fundamentally different: it fires **persistently on every page load** for
**every user** who visits `/board`, not just for a crafted URL.
Inspecting the HTTP response in Burp shows the `<script>` tag embedded in the
server's HTML — proof of server-side storage.
