# Marketing Flow · AI Agents (University of Cyberjaya)

Laman statik untuk pasukan **Corporate Marketing, Sponsorship & School**. Dihoskan di GitHub Pages dari folder `docs/`:
https://uoccyberjaya.github.io/Marketing-AI-Agents/

**Tiada pelayan, tiada log masuk, tiada kunci API.** Semuanya berjalan dalam pelayar.

## Ciri

- Dwibahasa **Bahasa Malaysia / English** (butang BM | EN di penjuru kanan atas).
- Menu sisi: **terbuka bila kursor diletakkan di atasnya**, boleh **ditutup** dengan butang `«` dan dibuka semula dengan `☰`.
- Logo UoC bergerak, ucapan "Selamat pagi" dengan **nama penuh** pengguna (diisi sekali, disimpan dalam pelayar).
- 4 segmen data: Sekolah (SMK / Swasta & Antarabangsa), Sponsorship, Agensi, Sekolah Terpilih. Cari, tapis, tambah, ubah, padam, eksport CSV.
- AI Marketing: Research → Marketing manager → Content → Content creator → Ads → Kelulusan Owner.

## Cara AI berfungsi (tanpa kuota akaun jabatan)

Setiap ejen **menjana prompt**. Pengguna menyalinnya ke AI pilihan sendiri (Claude, ChatGPT, Gemini...) menggunakan akaun sendiri, kemudian menampal jawapan JSON semula. Hasil disimpan dalam pelayar dan dimasukkan ke prompt ejen seterusnya. "Cari dengan AI" di segmen menggunakan kaedah yang sama.

## Data

- Data asal: `docs/data/*.json` (dijana daripada `seed/segments/`; sumber dan had dicatat dalam `seed/segments/*-notes.md`).
- Suntingan, profil, hasil ejen, metrik dan kelulusan disimpan dalam **localStorage** peranti pengguna. Gunakan **Tetapan → Eksport sandaran** untuk pindah atau kongsi data. Untuk menjadikan data asal kekal untuk semua orang, kemas kini `docs/data/*.json` melalui commit.

## Struktur `docs/`

| Fail | Fungsi |
|------|--------|
| `index.html`, `style.css` | Rangka dan tema |
| `app.js` | Logik laman (vanilla JS) |
| `prompts.js` | Penjana prompt 4 ejen dan prompt carian segmen |
| `i18n.js` | Teks BM / English |
| `data/` | Data sekolah, sponsorship, agensi |
| `assets/uoc-logo.png`, `assets/uoc-mark.png` | Logo rasmi UoC (penuh dan lambang C untuk menu) |

## Folder lama (boleh dipadam)

`gas/`, `server.js`, `lib/`, `agents/`, `public/`, `Install.cmd`, `Start.cmd`, `Build-Package.ps1`, `tools/`, `package*.json`, `.env.example` dan `PANDUAN.md` ialah versi lama (Apps Script / Node + kunci API). Laman baharu tidak menggunakannya.

## Uji setempat

```
cd docs
python -m http.server 8000
```
Buka http://localhost:8000 (jangan buka `index.html` terus dari fail; data dimuat melalui `fetch`).
