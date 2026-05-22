# Plan Web Rirekisho Generator

## Target

Membuat web generator `履歴書` dan `職務経歴書` untuk user Indonesia dan Inggris, tetapi tetap menerima input Jepang raw. Aplikasi harus gratis di-host, tidak butuh backend berbayar, punya jalur translator gratis/pluggable, dan bisa export Word/PDF.

## Riset Sumber

- Format `履歴書`: acuan utama adalah `厚生労働省履歴書様式例`. MHLW menjelaskan template baru dibuat setelah contoh JIS dihapus, supaya bisa dipakai luas sebagai referensi publik.
- Hosting static gratis:
  - Cloudflare Pages mendukung static HTML, build command `exit 0`, dan output directory custom.
  - GitHub Pages tersedia untuk repository publik di GitHub Free dan dapat mempublikasikan static files.
  - Netlify Free masih menyediakan deploy gratis, global CDN, dan deploy dari Git/API/AI sesuai halaman pricing.
- Translator:
  - LibreTranslate menyediakan endpoint `POST /translate` dengan `q`, `source`, `target`, `format`, dan `api_key` opsional tergantung instance.
  - MyMemory `GET` memakai parameter `q` dan `langpair`; `q` wajib UTF-8 dan maksimal 500 byte.

## Keputusan Arsitektur

1. Static-first.
   App hanya HTML/CSS/JS agar gratis di Cloudflare Pages, GitHub Pages, atau Netlify tanpa cold start, server, dan biaya compute.

2. Privacy by default.
   Draft tersimpan di `localStorage`. Data hanya keluar dari browser saat user memilih translate API eksternal.

3. Human-in-the-loop translation.
   Tidak ada klaim bahwa translator gratis selalu benar. Semua field Jepang editable, dan app menandai field kosong atau hasil yang belum berisi karakter Jepang.

4. Translator adapter.
   UI tidak terkunci ke satu vendor. Default mencoba MyMemory karena tidak butuh backend. LibreTranslate bisa dipakai kalau user punya endpoint gratis/self-hosted. Local helper menjadi fallback jujur untuk istilah umum.

5. Export browser-native.
   PDF memakai print-to-PDF browser agar teks Jepang memakai font sistem dan tetap rapi. Word memakai HTML `.doc` client-side supaya tidak butuh library npm atau server render.

## Scope Implementasi

- Form profil, foto, kontak, visa, posisi target, riwayat pendidikan/kerja, lisensi, motivasi, self PR, preferensi, ringkasan karier, skill, bahasa, dan pengalaman kerja.
- Preview A4 dua dokumen: `履歴書` dan `職務経歴書`.
- Tombol `Translate JA`, `Copy Raw`, `Word`, `PDF`, dan `Sample`.
- Autosave lokal.
- Responsive/mobile audit terdokumentasi di `docs/RESPONSIVE_AUDIT.md`.
- Konfigurasi deploy gratis:
  - `netlify.toml`
  - `.github/workflows/pages.yml`
  - `public/.nojekyll`

## Batasan yang Sengaja Dibuka

- `.doc` adalah Word-compatible HTML, bukan OOXML `.docx`.
- PDF direct download memakai dialog browser, bukan server-side renderer.
- MyMemory public endpoint punya limit dan kualitas bervariasi; LibreTranslate public instance bisa butuh API key. Karena itu field Jepang tetap wajib editable.

## Sumber

- MHLW resume format: https://jsite.mhlw.go.jp/saitama-roudoukyoku/hourei_seido_tetsuzuki/shokugyou_taisaku/rirekisyo-yoshiki.html
- Cloudflare Pages static HTML: https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- Netlify pricing: https://www.netlify.com/pricing/
- Netlify CLI deploy: https://cli.netlify.com/commands/deploy
- LibreTranslate API: https://docs.libretranslate.com/api/operations/translate/
- LibreTranslate usage: https://docs.libretranslate.com/guides/api_usage/
- MyMemory API spec: https://mymemory.translated.net/doc/spec.php
