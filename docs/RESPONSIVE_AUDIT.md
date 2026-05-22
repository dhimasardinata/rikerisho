# Responsive & Modern Web Audit

Audit ini dibuat untuk memastikan generator `履歴書 / 職務経歴書` tidak hanya terlihat bagus di desktop, tetapi juga tetap usable di mobile dan mengikuti praktik web modern yang relevan untuk static app.

## Standar yang Dipakai

- MDN Responsive Design: layout harus fleksibel untuk banyak ukuran layar, memakai grid/flex, media queries, dan viewport meta.
- MDN Viewport Meta: `width=device-width, initial-scale=1` diperlukan agar breakpoint mobile benar-benar aktif.
- W3C WCAG 2.2: target interaktif harus cukup besar/berjarak dan fokus keyboard tidak boleh tertutup.
- MDN CSP: `Content-Security-Policy` dipakai sebagai defense-in-depth untuk membatasi script/resource yang dapat dimuat.
- MDN Permissions Policy dan Referrer Policy: header dipakai untuk membatasi API sensitif dan mengurangi kebocoran URL lintas origin.
- MDN Fetch/Web Storage: app memakai `fetch()` untuk translator eksternal dan `localStorage` untuk draft lokal.

## Implementasi Saat Ini

- `public/index.html`
  - Sudah ada viewport meta.
  - Ada meta `Content-Security-Policy` agar proteksi tetap aktif di GitHub Pages.
  - Script dan stylesheet eksternal, bukan inline event handler.

- `public/styles.css`
  - Desktop: form dan preview dua kolom.
  - Tablet/medium: shell menjadi satu kolom pada `1120px`.
  - Header menjadi stacked pada `860px` agar toolbar tidak menekan brand.
  - Mobile: form menjadi satu kolom pada `720px`; A4 preview memakai `width: 100%`.
  - Tombol minimal `38px` tinggi, mendekati target sentuh modern dan lebih besar dari minimum WCAG 2.2 AA `24px`.

- `public/_headers` dan `netlify.toml`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy` membatasi script/style ke same-origin, image ke same-origin/data/blob, dan koneksi translator ke HTTPS atau endpoint lokal saat development.

## Verifikasi Lokal

Perintah yang sudah dijalankan:

```bash
node --check public/app.js
curl -I http://127.0.0.1:4173
chromium --headless=new --disable-gpu --no-sandbox --screenshot=/tmp/rikerisho-mobile-390.png --window-size=390,844 http://127.0.0.1:4173
chromium --headless=new --disable-gpu --no-sandbox --screenshot=/tmp/rikerisho-small-360.png --window-size=360,740 http://127.0.0.1:4173
chromium --headless=new --disable-gpu --no-sandbox --screenshot=/tmp/rikerisho-tablet-768.png --window-size=768,1024 http://127.0.0.1:4173
chromium --headless=new --disable-gpu --no-sandbox --print-to-pdf=/tmp/rikerisho-final.pdf http://127.0.0.1:4173
```

Hasil:

- `390x844` dan `360x740`: toolbar wrap rapi, form satu kolom, tidak ada elemen yang saling menimpa.
- `768x1024`: setelah patch, header memakai layout stacked supaya brand tidak pecah.
- PDF print CSS menghasilkan file `/tmp/rikerisho-final.pdf`.

## Sumber

- MDN Responsive Design: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
- MDN Viewport Meta: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport
- W3C WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- MDN Content Security Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
- MDN Permissions Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Permissions_Policy
- MDN Referrer Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy
- MDN Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- MDN localStorage: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
