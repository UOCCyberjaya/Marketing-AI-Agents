# Panduan Pemasangan - Marketing Flow · AI Agents

Panduan ini untuk sesiapa yang menerima pakej zip dan mahu menjalankan sistem ini pada laptop sendiri, dengan akaun dan kunci API sendiri. Tiada pengetahuan teknikal diperlukan.

## Apa yang anda perlukan

- Laptop Windows 10/11 dengan internet.
- Akaun Anthropic (boleh daftar dengan Gmail anda) untuk mendapatkan kunci API. Kunci ini yang membayar penggunaan AI, jadi setiap pengguna guna akaun sendiri.
- Telefon dalam WiFi yang sama dengan laptop (untuk kelulusan Owner dan shot list pencipta kandungan).

## Langkah 1: Pasang app (sekali sahaja)

1. Extract fail zip ke mana-mana folder, contohnya `C:\MarketingAI\Marketing-AI-Agents`. Jangan letak dalam folder OneDrive yang disegerakkan.
2. Klik dua kali `Install.cmd`.
   - Jika Node.js tiada, skrip akan memuat turun versi mudah alih ke folder `runtime\` (tiada hak admin diperlukan).
   - Kebergantungan dipasang automatik dan pintasan "Marketing AI Agents" dicipta di Desktop.
3. Jika Windows Firewall bertanya "Allow access" untuk Node.js, tekan **Allow** pada rangkaian Private. Tanpa ini telefon tidak dapat membuka app.

## Langkah 2: Dapatkan kunci API Anthropic (akaun Gmail anda sendiri)

1. Buka https://console.anthropic.com dan pilih **Continue with Google**, log masuk dengan Gmail anda.
2. Menu **Billing**: tambah kad dan kredit permulaan (contohnya USD 10-20). Kredit habis = ejen berhenti, tidak ada caj mengejut.
3. Menu **API Keys** → **Create Key** → beri nama (contoh: "marketing-laptop") → salin kunci yang bermula dengan `sk-ant-`. Kunci hanya ditunjukkan sekali.
4. Dalam app, tab **Tetapan** → bahagian "Claude API & kelulusan" → tampal kunci → **Simpan tetapan**. Lencana "MOD DEMO" akan hilang.

Kunci disimpan hanya dalam fail `data\settings.json` pada laptop ini. Jangan kongsi fail itu.

## Langkah 3: Isi profil perniagaan

Tab **Tetapan** → "Profil perniagaan": nama jenama, jenis perniagaan, produk, audiens, lokasi, platform, nada, bahasa output dan bajet iklan bulanan. Semua ejen membaca profil ini. Penjadual automatik hanya mula berjalan selepas nama jenama diisi.

## Langkah 4: Gunakan flow

| # | Siapa | Apa yang berlaku | Bila |
|---|---|---|---|
| 01 Research | AI | Cari trend dan apa orang cari di web | Isnin 08:00 |
| 02 Marketing manager | AI | Rancang minggu dan tulis brief | Isnin 08:30 (automatik selepas 01) |
| 03 Content | AI | Kapsyen, shot list, brief poster untuk hari ini | Setiap hari 07:00 |
| 04 Content creator | Manusia | Buka tab Pencipta di telefon, rakam ikut shot list, tanda siap, masukkan keputusan pos | Setiap hari |
| 05 Ads | AI | Potongan iklan dari shot yang dirakam, semak keputusan, cadang bajet | Setiap 2 hari 09:00 |
| 06 Owner | Anda | Tab Owner: Lulus atau Tolak perkara besar (RM500 ke atas atau strategik) | Bila ada |

Semua langkah AI juga boleh ditekan manual di tab **Flow**. Masa jadual boleh diubah di Tetapan.

Pelayan (tetingkap hitam `Start.cmd`) mesti terbuka supaya jadual automatik berjalan. Tutup tetingkap itu untuk berhenti.

## Akses dari telefon

Buka tab **Tetapan** atau **Owner** di laptop; alamat seperti `http://192.168.x.x:8795` dipaparkan. Taip alamat itu dalam pelayar telefon (WiFi sama). Tambah ke skrin utama untuk akses pantas.

## Anggaran kos

Model lalai `claude-opus-5-5`. Satu minggu penuh (Research + Manager sekali, Content 7 kali, Ads 3 kali) biasanya dalam lingkungan USD 2-6 bergantung pada panjang output. Jumlah token setiap larian dipaparkan dalam log di tab Flow. Untuk lebih murah, tukar model kepada `claude-sonnet-5-5` di Tetapan.

## Masalah biasa

- **"MOD DEMO" masih kelihatan**: kunci belum disimpan atau salah. Semak di Tetapan; status akan tunjuk `sk-ant-...` jika berjaya.
- **Ralat "authentication"** dalam log larian: kunci tidak sah atau telah dipadam di console. Cipta kunci baru.
- **Ralat "credit" / "billing"**: kredit akaun Anthropic habis. Tambah kredit.
- **Telefon tidak dapat buka**: pastikan WiFi sama, firewall dibenarkan, dan tetingkap pelayan masih terbuka.
- **Port 8795 digunakan program lain**: ubah `PORT=` dalam fail `.env`, kemudian mulakan semula.

## Kemas kini

Extract zip versi baru ke folder yang sama dan ganti fail. Folder `data\` (profil, kunci, sejarah) kekal dan tidak terjejas. Jalankan `Install.cmd` semula jika diminta.
