# Nota sumber – Sekolah Swasta & Antarabangsa (WP Kuala Lumpur + Selangor)

Dijana: 2026-12-08. Fail data: swasta.json (247 rekod).

## Bilangan rekod
| kategori | negeri | bilangan |
|---|---|---|
| Antarabangsa | Selangor | 118 |
| Antarabangsa | WP Kuala Lumpur | 48 |
| Swasta | Selangor | 68 |
| Swasta | WP Kuala Lumpur | 13 |

Pecahan "Swasta": 8 Sekolah Menengah Persendirian Cina (UEC), 45 Sekolah Menengah Agama Swasta (kod JAKIM), baki = sekolah menengah swasta akademik berdaftar SMIPS (KSSM / Cambridge).
Pecahan "Antarabangsa": 15 daripadanya ialah Sekolah Ekspatriat (kurikulum negara asal: Jepun, Perancis, Jerman, Taiwan, Korea, Indonesia, Iran, Iraq, Libya, Saudi) – ditanda "Sekolah Ekspatriat:" dalam medan kurikulum supaya mudah ditapis.

Kelengkapan medan: kod 245/247, telefon 233, emel 228, laman 213, yuran_anggaran 101.

## Sumber yang digunakan (mengikut keutamaan)
1. **KPM / BPS (moe.gov.my)** – TIDAK dapat dicapai secara automatik: portal dilindungi F5/Incapsula (halaman kosong 1.5 KB untuk /pendidikan/swasta, /muat-turun/pendidikan-swasta, laman BPS). SMIPS (smips.moe.gov.my) memerlukan log masuk. Tiada fail xlsx/pdf "Senarai Sekolah Antarabangsa"/"Senarai IPS" ditemui melalui carian web.
2. **data.gov.my** – hanya set data "Senarai Sekolah Rendah Agama (SRA) Swasta" (2018) dan data DOSM "schools_district" (agregat). Tiada senarai sekolah swasta/antarabangsa peringkat sekolah.
3. **eduswasta.my** (sumber utama rekod SMIPS) – direktori yang menyatakan datanya "Verified from SMIPS, MOE Malaysia" (dikemas kini Jun 2026) dan memaparkan **kod pendaftaran SMIPS** (cth. WUB0016, BUBH029, BPCA003, WPC0001, BVSA001) bersama alamat, poskod, telefon, emel, laman web dan yuran. Senarai yang dikikis: /international-schools/kuala-lumpur (42), /international-schools/selangor (114), /expatriate-schools/{kuala-lumpur,selangor} (7+8), /private-secondary-schools/{kuala-lumpur,selangor} (4+24), /chinese-independent-high-schools (8 di KL/Selangor). Medan 'sumber' setiap rekod menunjuk ke halaman profil sekolah di eduswasta.my.
4. **eduagama.my** (sumber rekod agama) – direktori berasaskan **SIMPENI (JAKIM)**; jenis "Sekolah Menengah Agama Swasta (SMAS)" Selangor (46, 6 entri "Kafai"/KAFA dibuang) + Wilayah Persekutuan (5). Memberi kod JAKIM, daerah, alamat, telefon, emel, laman web. Daerah bagi WP ialah "Zon 2/4/6" mengikut SIMPENI.
5. **Laman web sekolah** – Oakbridge International School (oakbridge.edu.my) untuk alamat/telefon/emel.
6. **Direktori** – schooladvisor.my (laman web 8 sekolah persendirian Cina), educationdestinationmalaysia.com (senarai rujukan silang + nama/laman Kueen Lai International Secondary School), Wikipedia (List of schools in KL/Selangor, Chinese independent high school) – untuk nama/laman web sahaja.

## Nota kebolehpercayaan
- Kod SMIPS/JAKIM dan butiran hubungan diambil daripada direktori pihak ketiga yang menyalin daftar rasmi; tidak disahkan terus dengan KPM/JAKIM. Nombor telefon/emel sekolah agama kecil mungkin nombor peribadi/Gmail seperti dalam SIMPENI.
- Yuran (yuran_anggaran) hanya diisi jika eduswasta memaparkan julat setahun yang jelas ("RM x – RM y per year" atau jadual yuran tahunan); nilai per penggal/sebulan dibuang. Anggap sebagai anggaran 2025/26; sahkan dengan sekolah.
- Medan 'kurikulum' bagi sekolah antarabangsa ialah ringkasan eduswasta (kadangkala generik "International"); bagi SMAS ia ialah label kurikulum SIMPENI yang generik.
- Nama mengikut ejaan daftar (cth. "Asia Pasific International School", "Briton International School", "Sekolah Methodist Wesley").
- Beberapa pengendali mempunyai >1 pendaftaran (cth. Lycee Francais KL & Hevea, Sekolah Jerman/Ekspatriat Jerman, Sekolah Ekspatriat Iran x2, Inspiros x3, Pine Hills x3, Collinz x2) – setiap kod SMIPS dikekalkan sebagai rekod berasingan.
- Sekolah yang sama mungkin muncul dua kali dengan kod SMIPS (akademik) dan kod JAKIM (agama), cth. Sekolah Menengah Abedeen (SMIPS) vs Sekolah Menengah Islam Abedeen (JAKIM); Greenview.
- Dibuang: pendaftaran peringkat rendah sahaja (7 "International Primary School"/Montessori: St. John's Int'l Primary, Aspiration Int'l Primary, Collinz Int'l Primary, Inspiros Int'l Primary, Malaya Int'l Primary, Maverick Int'l Primary, Brainy Bunch Int'l Islamic Montessori Gombak); sekolah di WP Putrajaya (Nexus, Spectrum Putrajaya kecuali yang didaftarkan SMIPS di bawah Selangor – Spectrum International School BUBI006 dikekalkan mengikut daftar); sekolah di Negeri Sembilan (Epsom, Matrix, KTJ).
- Penjenamaan semula yang disahkan: GEMS Tropicana Metropark -> Sri KDU International School (Subang Jaya); Beaconhouse Newlands Cheras -> Reigate Grammar International School; Sekolah Sri Garden -> Taylor's International School KL; Alnoor -> AIS International School.

## Jurang / tidak dapat disahkan
- Tiada akses kepada senarai rasmi BPS/SMIPS – pengesahan rasmi diperlukan sebelum penerbitan.
- Sekolah Menengah Hafiz (Klang) – dinamakan dalam laporan Kosmo sebagai sekolah swasta berdaftar KPM; tiada alamat/telefon ditemui – tidak dimasukkan.
- Kueen Lai International Secondary School (Kajang) – laman web 503; hanya nama/laman/daerah dimasukkan (kod, alamat, telefon kosong).
- Sapura Smart School, Itqan Integrated School, Elite International School, Sekolah Sri Nobel/Sri Sedaya – tidak dapat disahkan; tidak dimasukkan.
- 33 rekod tanpa poskod (kebanyakan SMAS – alamat SIMPENI tidak lengkap); 14 tanpa telefon; 34 tanpa laman web.
- Maahad tahfiz swasta (478 di Selangor dalam SIMPENI) TIDAK dimasukkan kerana bukan "sekolah menengah" berkurikulum akademik; hanya jenis SMAS diambil.
