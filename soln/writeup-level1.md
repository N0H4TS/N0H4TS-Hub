# Level 1 — Reflected XSS

## Vulnerability

`GET /search?q=` renders the query string directly into the HTML response without
HTML-escaping. The server-side template does:

```js
`<p class="search-label">Showing results for: ${q}</p>`
```

Any HTML or JavaScript in `q` is embedded verbatim into the page.

## Exploit

1. Register and log in. On successful auth the server sets a path-scoped cookie
   `_k1=n0h4ts{...}` (Path=/search) alongside the HttpOnly session cookie.

2. Navigate to the search page and try a benign search — observe your term appears
   in the "Showing results for:" line and in the URL bar (`?q=yourterm`).

3. Inject the XSS payload via the URL:

   ```
   /search?q=<script>alert(document.cookie)</script>
   ```

4. The server reflects the script tag into the HTML response. The browser executes
   it, and the `_k1` cookie (containing the flag) appears in the alert.

5. Confirm it is **not** stored: navigate to `/board` — nothing fires there.

## Flag

```
n0h4ts{r3fl3ct3d_xss_s34rch_qu3ry_1nj3ct3d}
```

## Why it works

The `_k1` cookie is not HttpOnly, so JavaScript can read it via `document.cookie`.
It is path-scoped to `/search`, meaning it only appears in `document.cookie` when
the current page URL starts with `/search` — isolating it from the other levels.
