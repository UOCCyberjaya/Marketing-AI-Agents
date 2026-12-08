# Marketing Flow · AI Agents (University of Cyberjaya)

Laman statik untuk pasukan **Corporate Marketing, Sponsorship & School**. Dihoskan di GitHub Pages dari folder `docs/`:
https://uoccyberjaya.github.io/Marketing-AI-Agents/

Laman berjalan dalam pelayar. Apps Script (folder `gas/`) hanya digunakan sebagai proksi AI (kunci API) dan simpanan gambar staf.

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

## Sambungan AI automatik dan gambar staf

Proksi AI dan simpanan gambar berjalan dalam projek Apps Script sedia ada (folder `gas/`, akaun arilfahmi9). URL `/exec` sudah dimasukkan dalam `docs/config.js` (`aiUrl`), jadi tiada langkah pemasangan.

- **Kunci API:** Owner buka **Tetapan → Sambungan AI automatik**, tampal kunci Anthropic (sk-ant-...), Simpan, Uji kunci. Kunci disimpan dalam Script Properties, tidak pernah dalam laman atau GitHub. Model lalai Sonnet 5.5 (Laju), boleh tukar ke Opus 5.5.
- **Pengesahan:** proksi membaca `config.js` dari GitHub Pages (cache 10 minit) dan mengira hash kata laluan dengan formula yang sama seperti `app.js`. Bila staf menukar kata laluan sendiri, hash baharu turut disimpan di proksi.
- **Had:** 30 permintaan AI sehari setiap staf (Script Property `DAILY_LIMIT`). Peranan Lihat sahaja tidak boleh guna AI. Prompt Research mendapat web search (maks 3 carian).
- **Gambar staf:** setiap staf muat naik gambar sendiri (klik avatar → Muat naik gambar); Owner boleh muat naik untuk sesiapa di Tetapan (butang 📷). Pelayar menyimpan versi full HD (sisi panjang maks 1920px) dan thumbnail 480px ke sheet `Photos` dalam Google Sheet data. Thumbnail boleh dibaca tanpa log masuk (untuk avatar).
- URL `/exec` dibuka terus kini mengubah hala ke laman GitHub Pages.
- Deploy backend: `powershell -NoProfile -ExecutionPolicy Bypass -File C:UsersApexMarketing-AI-Agents-gas-arilDeploy.ps1 -Desc "..."`
