# Rirekisho Generator

Static web app untuk membuat dokumen Jepang:

- `履歴書` untuk format resume Jepang.
- `職務経歴書` untuk CV/riwayat kerja.
- Input sumber bisa bahasa Indonesia, Inggris, atau Jepang raw.
- Output Jepang selalu bisa diedit sebelum export.
- Export Word-compatible `.doc` dan PDF lewat dialog print browser.

## Jalankan Lokal

```bash
python3 -m http.server 4173 --directory public
```

Buka `http://127.0.0.1:4173`.

## Arsitektur

Aplikasi dibuat static-first: `public/index.html`, `public/styles.css`, dan `public/app.js`. Tidak ada backend, database, atau proses build. Draft tersimpan di `localStorage` browser, jadi data CV tidak dikirim ke server kecuali user menekan `Translate JA`.

Translator dibuat sebagai adapter:

- `Auto gratis`: coba MyMemory dulu, lalu LibreTranslate kalau endpoint diisi.
- `MyMemory`: REST API gratis dengan batas per request 500 byte.
- `LibreTranslate`: API open-source; bisa pakai instance self-hosted atau endpoint yang user punya.
- `Local helper`: glossary kecil untuk istilah CV umum, tidak berpura-pura menjadi penerjemah penuh.
- `日本語 raw`: source Jepang dipakai langsung.

Riset dan keputusan teknis ada di [docs/PLAN.md](docs/PLAN.md).
Audit responsive/mobile dan standar web modern ada di [docs/RESPONSIVE_AUDIT.md](docs/RESPONSIVE_AUDIT.md).

## Deploy Gratis

### Cloudflare Pages

Cloudflare Pages cocok untuk versi production gratis karena app ini static.

- Build command: `exit 0`
- Build output directory: `public`
- Production branch: `main`

### GitHub Pages

Workflow `.github/workflows/pages.yml` sudah disiapkan. Setelah repo dipush ke GitHub:

1. Buka repository Settings.
2. Buka Pages.
3. Pilih source `GitHub Actions`.
4. Push ke branch `main` atau jalankan workflow manual.

### Netlify

`netlify.toml` memakai publish directory `public`. Untuk deploy manual:

```bash
netlify deploy --prod --dir public
```

Atau upload folder `public` lewat dashboard Netlify.

## Export

- Tombol `Word` membuat file `.doc` yang bisa dibuka di Microsoft Word, LibreOffice, atau Google Docs.
- Tombol `PDF` membuka dialog print. Pilih `Save to PDF` / `Simpan sebagai PDF`.

## Catatan Kualitas Terjemahan

Terjemahan gratis tidak setara human review. App ini sengaja memakai pola human-in-the-loop: engine membuat draft Jepang, indikator `JA missing` dan `Perlu cek` menandai field yang belum aman, lalu user mengedit field Jepang sebelum download.
