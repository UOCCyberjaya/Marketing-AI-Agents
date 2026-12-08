# Marketing Flow · AI Agents

Sistem pemasaran kecil yang mengikut flow:

```
01 Research (AI)  ->  02 Marketing manager (AI)  ->  03 Content (AI)
                                                            |
06 Owner (You)    <-  05 Ads (AI)                <-  04 Content creator (Human)
```

| # | Peranan | Siapa | Buat apa | Kadens |
|---|---------|-------|----------|--------|
| 01 | Research | AI | Cari trend & apa yang orang cari (web search) | Isnin pagi |
| 02 | Marketing manager | AI | Rancang minggu, tulis brief untuk Content & Ads | Isnin |
| 03 | Content | AI | Kapsyen, shot list, brief poster | Setiap hari |
| 04 | Content creator | Manusia | Buka app, rakam ikut shot list, tanda siap, masukkan keputusan | Setiap hari |
| 05 | Ads | AI | Potongan iklan dari rakaman siap, semak keputusan, cadang bajet | Setiap 2 hari |
| 06 | Owner | Anda | Lulus / tolak perkara besar, dari telefon | Bila perlu |

Humans do human work. AI does the rest.

## Mula

1. Pasang Node.js 20+ (laptop ini: Node 26).
2. Klik dua kali `Start.cmd` (atau `npm install` lalu `node server.js`).
3. Buka http://localhost:8795. Dari telefon (WiFi sama): `http://<IP-laptop>:8795` (ditunjukkan di tab Tetapan dan Owner).
4. Tab **Tetapan**: isi profil perniagaan, masukkan kunci API Anthropic (atau letak dalam `.env`, lihat `.env.example`).
5. Tab **Flow**: tekan "Research → Manager", kemudian "Kandungan hari ini".

Tanpa kunci API, app berjalan dalam **mod demo** (output contoh, tiada panggilan API) supaya flow boleh dicuba dahulu.

## Pasang pada laptop lain (pengguna / Gmail lain)

1. Di laptop ini: `powershell -NoProfile -ExecutionPolicy Bypass -File Build-Package.ps1` menghasilkan `Marketing-AI-Agents_<tarikh>.zip` di Desktop (tanpa node_modules, data, .env).
2. Hantar zip. Di laptop penerima: extract, klik dua kali `Install.cmd` (muat turun Node mudah alih ke folder `runtime` jika tiada, pasang SDK, cipta pintasan Desktop, buka app).
3. Penerima daftar akaun Anthropic dengan Gmail sendiri, cipta kunci API, tampal di tab Tetapan. Setiap laptop ada folder `data` dan kunci sendiri; tiada data dikongsi antara pemasangan.

Panduan penuh untuk penerima: `PANDUAN.md`.

## Versi Google Apps Script (untuk satu pasukan, akses dari mana-mana)

Folder `gas/` ialah port penuh sistem ini ke Apps Script + Google Sheet (tiada laptop perlu dihidupkan):

- `Code.gs`: UI (HtmlService) + API (`api(action, payload, token)` melalui google.script.run, juga `doPost` JSON), ejen, penjadual (trigger `tick` 30 minit), baris gilir larian (`processQueue`), log masuk staf (dropdown nama + PIN, token HMAC), peranan admin / owner / manager (dipaparkan sebagai PIC) / creator.
- Data: satu Google Sheet dicipta automatik (sheet `Store` = JSON dipecah 45k aksara setiap sel; `Staff`, `Approvals`, `Metrics`, `Runs`).
- Kunci API disimpan dalam Script Properties (`ANTHROPIC_API_KEY`), dimasukkan melalui tab Tetapan.
- Research guna web search `max_uses` 4 pada effort rendah kerana had 6 minit setiap larian Apps Script. Jika larian kerap tamat masa, tukar model kepada `claude-sonnet-5-5` di Tetapan.
- `StaffSeed.gs` (hanya dalam folder clasp, tidak dalam repo) mengisi roster dari eksport BrioHR semasa setup pertama; PIN lalai = 4 digit terakhir Staff ID.

Deploy: `powershell -NoProfile -ExecutionPolicy Bypass -File C:\Users\Apex\Marketing-AI-Agents-gas-aril\Deploy.ps1 -Desc "..."` (clasp `--user aril`). Selepas deploy pertama, pemilik skrip buka URL exec sekali untuk memberi kebenaran, log masuk sebagai admin, Tetapan → "Pasang / semak penjadual", kemudian masukkan kunci API dan profil.

Ujian logik tanpa Google: `node harness.js` dalam scratchpad gastest (shim SpreadsheetApp/PropertiesService/ScriptApp/Utilities) menjalankan setup, log masuk, rantaian research → manager, baris gilir, kelulusan, metrik, staf, chunking Store dan tick.

## Penjadual automatik

Pelayan mesti berjalan. Masa boleh diubah di Tetapan. Lalai:

- Research 08:00 dan Manager 08:30 pada hari Isnin (Manager dijalankan automatik selepas Research siap).
- Content 07:00 setiap hari.
- Ads 09:00 setiap 2 hari.

Penjadual tidak auto-jalan selagi nama jenama dalam profil kosong. Larian manual pada hari yang sama menghalang larian automatik berganda.

## Kelulusan Owner

Ejen Manager dan Ads meletakkan keputusan yang `needs_owner` atau bernilai >= ambang (lalai RM500) ke tab Owner. Owner lulus/tolak dengan nota; keputusan itu dibaca oleh ejen pada larian seterusnya.

## Teknikal

- Backend: `server.js` (Node `http`, tiada framework), data JSON dalam `data/` (diabaikan git).
- Ejen: `agents/index.js`; skema output `agents/schemas.js`; data demo `agents/demo.js`.
- Claude API: `lib/claude.js` menggunakan `@anthropic-ai/sdk`, model lalai `claude-opus-5-5`, structured output (`output_config.format`), web search server tool untuk Research, server-side refusal fallback (beta) dihidupkan dan dimatikan sendiri jika API menolaknya.
- Frontend: `public/` vanilla HTML/CSS/JS, mobile-first.
- Anggaran kos: setiap larian penuh minggu (Research + Manager) kira-kira 30k-60k token; Content/Ads harian lebih kecil. Token setiap larian dipaparkan dalam log larian.

## Endpoint

| Kaedah | Laluan | Fungsi |
|--------|--------|--------|
| GET | `/api/state` | Semua data untuk UI |
| POST | `/api/profile` | Simpan profil perniagaan |
| POST | `/api/settings` | Kunci API, model, ambang, jadual |
| POST | `/api/run/:agent` | Mula ejen (`research`, `manager`, `content`, `ads`), body `{then, date}` |
| POST | `/api/approvals/:id` | `{status: approved|rejected|pending, note}` |
| POST | `/api/content/:date/shots` | `{filmed:{S1:true}, creatorNotes}` |
| POST / DELETE | `/api/metrics`, `/api/metrics/:id` | Keputusan pos / iklan |
| GET | `/api/history/:kind` | `research`, `plan`, `ads` |
