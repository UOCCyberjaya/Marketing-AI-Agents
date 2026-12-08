# Marketing Flow · AI Agents

Laman web untuk pasukan **Corporate Marketing, Sponsorship & School** (Universiti Cyberjaya): 4 segmen data kerja + flow pemasaran dengan ejen AI.

- Laman web (GitHub Pages, folder `docs/`): https://uoccyberjaya.github.io/Marketing-AI-Agents/
- Backend + pautan ganti (Google Apps Script, folder `gas/`): URL `/exec` deployment (lihat `C:\Users\Apex\Marketing-AI-Agents-gas-aril\deployment.txt`). URL `/exec` melayan UI yang sama (gas/Index.html dijana dari docs/).
- Data: satu Google Sheet (dicipta automatik oleh skrip): `Store` (JSON), `Staff`, `Approvals`, `Metrics`, `Runs`, `Sekolah`, `Sponsorship`, `Agensi`, `SekolahTerpilih`.

## 4 segmen

| # | Segmen | Isi | Siapa isi |
|---|--------|-----|-----------|
| 1 | Sekolah | (a) SMK di WP Kuala Lumpur & Selangor, (b) sekolah swasta & antarabangsa: nama, kod KPM, daerah/PPD, alamat, telefon, emel, laman, kurikulum | Seed dari sumber awam (`seed/segments/`), semua staf boleh tambah/ubah; Owner/Pengurus boleh padam & "Cari dengan AI" |
| 2 | Sponsorship | Biasiswa/pinjaman/bantuan/zakat untuk pelajar universiti yang terbuka untuk dipohon: syarat, nilai, tempoh, pelajar IPTS layak?, pautan rasmi | sama |
| 3 | Agensi | Agensi kerajaan & swasta berkaitan pendidikan: KPM & bahagian, KPT & agensi, 16 JPN, PPD Selangor/KL, Yayasan Negeri, GLC, persatuan | sama |
| 4 | Sekolah Terpilih | Sekolah angkat pilihan pasukan: PIC sekolah, PIC staf, status (Dicadang → Dihubungi → Lawatan → MoU → Aktif), program, catatan | Staf isi; boleh "⭐ Jadikan sekolah terpilih" dari rekod Sekolah |

Sumber dan had data seed ada dalam `seed/segments/*-notes.md` (SMK: senarai KPM Jun 2022; swasta/antarabangsa: daftar SMIPS/JAKIM melalui direktori eduswasta/eduagama; sponsorship & agensi: laman rasmi, dicatat dalam medan `sumber`). Medan yang tidak pasti dibiarkan kosong, bukan diteka.

## AI Marketing flow

```
01 Research (AI)  ->  02 Marketing manager (AI)  ->  03 Content (AI)
                                                            |
06 Owner (You)    <-  05 Ads (AI)                <-  04 Content creator (Human)
```

Ejen dijalankan **segerak**: tekan butang, keputusan muncul terus (biasanya 20-90 saat; Research dengan web search paling lama). Tiada mod demo: tanpa kunci API Anthropic, butang ejen dimatikan dan UI menunjukkan arahan memasang kunci (Tetapan → Claude API). Model lalai `claude-sonnet-5-5` ("Laju"); `claude-opus-5-5` ("Terbaik") boleh dipilih. Penjadual (trigger `tick` 30 minit) menjalankan Research+Manager (Isnin), Content (harian), Ads (2 hari) bila kunci dan profil ada.

## Peranan & log masuk

Pilih nama + PIN. PIN lalai = nombor dalam Staff ID (UOC436 → 436); Sheets menyimpan PIN sebagai nombor, jadi 436 dan 0436 kedua-duanya diterima. Peranan: **Owner / PIC** (lulus keputusan besar, tetapan, staf, padam rekod), **Pengurus** (jalankan ejen, tetapan, staf), **Pencipta** (shot list, keputusan pos, lihat & isi segmen). Roster awal: `StaffSeed.gs` (hanya dalam folder clasp, tidak dalam repo).

## Struktur

- `docs/` laman web: `index.html`, `style.css`, `app.js` (vanilla JS; `API_URL` = URL exec Apps Script; panggilan `fetch` POST `text/plain` tanpa preflight). Cache `localStorage` untuk keadaan & senarai segmen supaya paparan serta-merta.
- `gas/Code.gs` backend: `api(action, payload, token)`; `doPost` JSON; `doGet` melayan `Index.html`. Memo per permintaan (setiap sheet dibaca sekali), Store dibaca dalam satu panggilan bila ≤150 baris.
- `gas/SegmentSeed.gs` dijana oleh `node tools/build-segment-seed.cjs` dari `seed/segments/*.json`; diimport sendiri bila sheet segmen kosong (atau tindakan `segImport`).
- `gas/Index.html` dijana oleh `node tools/build-gas-index.cjs` (jangan edit manual).
- Deploy: `powershell -NoProfile -ExecutionPolicy Bypass -File C:\Users\Apex\Marketing-AI-Agents-gas-aril\Deploy.ps1 -Desc "..."` (bina Index.html, salin gas/* ke src/, `clasp --user aril push`, kemas kini deployment).
- Ujian: `node harness2.js` (scratchpad gastest; shim Apps Script + Claude palsu, 64 semakan) dan ujian Chrome headless `docs/` dengan fetch palsu (scratchpad webtest, 36 semakan).

## Tindakan API (`{action, payload, token}`)

| Tindakan | Siapa | Fungsi |
|----------|-------|--------|
| `staffNames`, `login`, `ping` | semua | tanpa token |
| `state` | semua | semua data flow untuk UI |
| `run {agent}` | content: semua; lain: Owner/Pengurus | jalankan ejen segerak → `{status, summary, error}` |
| `shots`, `metricAdd`, `metricDelete`, `content {date}`, `history {kind}` | semua | pencipta |
| `approval {id, status, note}` | Owner | kelulusan |
| `segList {kind}`, `segSave {kind, row}` | semua | segmen `sekolah`, `sponsorship`, `agensi`, `terpilih` |
| `segDelete`, `segImport {kind, force}`, `segAi {kind, query}` | Owner/Pengurus | padam, import seed, cadangan AI (web search) |
| `profile`, `settings`, `staffList`, `staffSave`, `staffAdd`, `setup` | Owner/Pengurus | tetapan |

## Versi Node tempatan (lama)

`server.js`, `lib/`, `agents/`, `public/`, `Install.cmd`, `Build-Package.ps1`, `PANDUAN.md` ialah versi awal yang berjalan di laptop sendiri (port 8795, mod demo tanpa kunci). Dikekalkan untuk rujukan; versi utama kini laman web + Apps Script di atas.
