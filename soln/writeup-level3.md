# Level 3 — DOM XSS

## Vulnerability

`/spotlight` serves a page with inline JavaScript that reads `location.hash` and
writes it into the DOM using `innerHTML`:

```js
display.innerHTML = '<h2>Spotlight: ' + decodeURIComponent(location.hash.slice(1)) + '</h2>'
                  + '<p class="muted">A valued member of the n0h4ts crew.</p>';
```

The hash fragment (`#...`) is never sent to the server — no network request is made
when it changes. The vulnerability lives entirely in the client-side JavaScript.

## Why `<script>` fails

HTML spec §8.4: scripts inserted via `innerHTML` are not executed. Injecting
`<script>alert(1)</script>` stores the node but the browser never runs it.

## Exploit

1. Log in. The server sets `_k3=n0h4ts{...}` (Path=/spotlight).

2. Navigate to `/spotlight` and try:
   ```
   /spotlight#<script>alert(document.cookie)</script>
   ```
   No alert fires. Notice: Burp shows **no request** leaves the browser when the
   hash changes — confirming this is purely client-side.

3. Try a random string (`/spotlight#hello`) — the display updates with "Spotlight: hello".
   This confirms the hash is being rendered.

4. Use an event-handler-based payload instead:
   ```
   /spotlight#<img src onerror=alert(document.cookie)>
   ```
   The `<img>` tag is inserted into the DOM, its `src` fails to load, the `onerror`
   handler fires, and the `_k3` cookie (containing the flag) appears in the alert.

5. Check the page source in Burp — the vulnerability is the `innerHTML` line in
   the inline `<script>` block served with the page.

## Flag

```
n0h4ts{d0m_xss_sp0tl1ght_1nn3rHTML_pwn3d}
```
