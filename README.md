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

## Log masuk dan peranan

Staf log masuk dengan nama (atau ID staf) dan kata laluan. Senarai staf dan profil perniagaan ada dalam `docs/config.js` (kata laluan disimpan sebagai cincangan).

| Peranan | Boleh |
|---------|-------|
| Owner (Ahmad Kamil, UOC436) | Tetapan, urus staf/peranan/kata laluan, kelulusan |
| Pengurus | Lulus keputusan di Kelulusan Owner |
| Staf | Guna segmen dan ejen AI; tidak boleh buka Tetapan |

Owner menukar peranan, kata laluan dan profil di **Tetapan**, kemudian tekan **Eksport config.js** dan ganti `docs/config.js` di GitHub. Selagi belum diganti, perubahan hanya berkesan pada peranti Owner. Laman statik tidak boleh melindungi data sepenuhnya; log masuk mengenal pasti staf (ucapan, PIC, kelulusan).

## Cara AI berfungsi (tanpa kuota akaun jabatan)

Setiap ejen **menjana prompt**. Pengguna menyalinnya ke AI pilihan sendiri (Claude, ChatGPT, Gemini...) menggunakan akaun sendiri, kemudian menampal jawapan JSON semula. Hasil disimpan dalam pelayar dan dimasukkan ke prompt ejen seterusnya. "Cari dengan AI" di segmen menggunakan kaedah yang sama.

## Data

- Data asal: `docs/data.js` (dijana daripada `seed/segments/`; sumber dan had dicatat dalam `seed/segments/*-notes.md`).
- Suntingan, profil, hasil ejen, metrik dan kelulusan disimpan dalam **localStorage** peranti pengguna. Gunakan **Tetapan → Eksport sandaran** untuk pindah atau kongsi data. Untuk menjadikan data asal kekal untuk semua orang, kemas kini `docs/data.js` melalui commit.

## Struktur `docs/`

| Fail | Fungsi |
|------|--------|
| `index.html`, `style.css` | Rangka dan tema |
| `app.js` | Logik laman (vanilla JS) |
| `prompts.js` | Penjana prompt 4 ejen dan prompt carian segmen |
| `i18n.js` | Teks BM / English |
| `data.js` | Data asal sekolah, sponsorship, agensi |
| `config.js` | Senarai staf (peranan, kata laluan berhash) dan profil perniagaan |
| `logo.js` | Logo rasmi UoC (penuh dan lambang C), dibenamkan dalam fail |

## Folder lama (boleh dipadam)

`gas/`, `server.js`, `lib/`, `agents/`, `public/`, `Install.cmd`, `Start.cmd`, `Build-Package.ps1`, `tools/`, `package*.json`, `.env.example` dan `PANDUAN.md` ialah versi lama (Apps Script / Node + kunci API). Laman baharu tidak menggunakannya.

## Uji setempat

```
cd docs
python -m http.server 8000
```
Buka http://localhost:8000. Laman juga boleh dibuka terus dari fail `index.html`.

## Sambungan AI automatik (pilihan)

Secara lalai laman menjana prompt yang anda tampal sendiri ke AI. Untuk butang **⚡ Jana dengan AI**, pasang `ai-proxy/Code.gs` sebagai projek Apps Script berasingan:

1. script.google.com, projek baharu, tampal `ai-proxy/Code.gs`.
2. Project Settings > Script Properties: `ANTHROPIC_API_KEY` (kunci baharu), `STAFF_JSON` (salin dari Tetapan > Salin STAFF_JSON untuk AI). Pilihan: `DAILY_LIMIT` (lalai 30 sehari setiap staf).
3. Jalankan fungsi `testKey` sekali dan beri kebenaran, kemudian Deploy > New deployment > Web app (Execute as: Me, Access: Anyone).
4. Salin URL `/exec`, tampal di Tetapan > Sambungan AI automatik, kemudian Eksport config.js dan ganti di GitHub.
5. Selepas menukar kata laluan atau peranan staf, salin STAFF_JSON semula ke Script Properties.

Kunci API kekal di Apps Script. Peranan Lihat sahaja tidak boleh menggunakan AI.
