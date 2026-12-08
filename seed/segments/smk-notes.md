# SMK list: WP Kuala Lumpur + Selangor -- notes

Compiled 2026-12-08. Output: smk.json (383 records: WP Kuala Lumpur 104, Selangor 279).

## Sources used
1. **KPM official school list, Jun 2022 release** ("Senarai Sekolah Rendah dan Menengah", moe.gov.my > Muat Turun > Laporan dan Statistik > Senarai Sekolah). The moe.gov.my portal is behind an Imperva bot wall (curl and WebFetch both get an empty challenge page) and the Internet Archive was offline, so the xlsx could not be downloaded directly. The same KPM release is re-hosted verbatim (10,230 schools, all KPM fields incl. kod, alamat, poskod, bandar, telefon, faks, e-mel, PPD, enrolment, coordinates) in the MIT-licensed repo https://github.com/apitlekays/MySchoolList (src/school.json, src/district.json, src/state.json, v1.2.0 "MOE June 2022"). That file is the data source for every record; "sumber" points to it.
2. **DOSM / data.gov.my "schools_district"** (https://open.dosm.gov.my/data-catalogue/schools_district, API https://api.data.gov.my/data-catalogue?id=schools_district), EMIS-derived counts as at 2025-06-30, used only to validate totals: Sekolah Menengah Kerajaan = **104 in WP Kuala Lumpur** (list has 104, exact match) and **281 in Selangor** (list has 279, i.e. about 2 schools opened since Jun 2022 are missing).
3. **Wikipedia** "List of schools in Kuala Lumpur" / "List of schools in Selangor" (raw wikitext) for a name cross-check only: all SMK/SMJK names on both pages are present in the list (SMJKs appear in KPM naming as "SEKOLAH MENENGAH KEBANGSAAN <name>"); only private/international/independent schools and MINDEF's Royal Military College did not match, as expected.
4. Searched but not usable: archive.data.gov.my (only subset lists: PPI 2018, SBP 2018/2022, Petaling Perdana 2023, Pahang etc.; national 2015 list is older), emisonline.moe.gov.my (login only, no public directory), jpnselangor/jpwpkl.moe.gov.my (redirect to KPM portal shell), sapsnkra (unreachable). News searches for new schools 2023-2026 (Utusan 12 Jan 2026, Sinar Harian 24 Feb 2025, Budget 2026 lists) named no operating new SMK in KL/Selangor; Budget-2026 schools (SMK Eco Grandeur, Setia Alam 2, Kota Kemuning 2, Cyberjaya 2, Bukit Puchong, Bandar Mahkota Cheras, Intan Baiduri, Bukit Jalil complex) are approved-for-construction, not yet operating, so they were NOT added.

## What is included
All KPM secondary-level ("Menengah") institutions in the two states. "jenis" follows the brief; the original KPM type is kept in the extra field "jenisKpm":
- SMK = harian SMK; SMJK = the 7 conforming Chinese secondary schools (KPM codes them SMK; identified via Wikipedia's SMJK lists); SMKA; SBP (incl. SM Sains and SBP Integrasi); KV (Kolej Vokasional).
- lain = SM SABK/SAM (state-religious schools aided by KPM), KT6 (Kolej Tingkatan Enam), SM Khas, Sekolah Sukan, Sekolah Seni, SMT Cheras, SBJK. Filter on jenisKpm if these are not wanted.

## Counts per state and jenis
| negeri / jenis | n |
|---|---|
| Selangor / SMK | 223 |
| Selangor / lain | 31 |
| Selangor / KV | 8 |
| Selangor / SBP | 9 |
| Selangor / SMJK | 5 |
| Selangor / SMKA | 3 |
| WP Kuala Lumpur / SMK | 87 |
| WP Kuala Lumpur / lain | 9 |
| WP Kuala Lumpur / SBP | 3 |
| WP Kuala Lumpur / SMJK | 2 |
| WP Kuala Lumpur / KV | 2 |
| WP Kuala Lumpur / SMKA | 1 |

## Counts per PPD (daerah)
| WP Kuala Lumpur | n |
|---|---|
| PPW Bangsar Pudu | 54 |
| PPW Keramat | 25 |
| PPW Sentul | 25 |

| Selangor | n |
|---|---|
| PPD Gombak | 36 |
| PPD Hulu Langat | 40 |
| PPD Hulu Selangor | 17 |
| PPD Klang | 40 |
| PPD Kuala Langat | 18 |
| PPD Kuala Selangor | 21 |
| PPD Petaling Perdana | 49 |
| PPD Petaling Utama | 28 |
| PPD Sabak Bernam | 17 |
| PPD Sepang | 13 |

(DOSM 2025 by administrative district, Selangor: Gombak 36, Ulu Langat 40, Ulu Selangor 17, Klang 40, Kuala Langat 19, Kuala Selangor 22, Petaling 77, Sabak Bernam 17, Sepang 13 = 281. The list differs only in Kuala Langat 18 vs 19 and Kuala Selangor 21 vs 22.)

## Field reliability
- kod, nama, negeri, daerah (PPD/PPW), alamat (alamat + bandar), poskod, emel: filled for 100% of records, straight from the KPM file. E-mails are the KPM-standard <kod>@moe.edu.my addresses.
- telefon: 379/383 filled. Only normalisation applied: a missing leading 0 restored and 03-XXXXXXXX hyphenation; nothing invented. 4 blank; non-03 oddities left as raw digits: BFT5001 054541632, BEA8670 0167406272.
- laman: not in the KPM dataset, left empty for all.
- Names are in KPM upper-case form (SEKOLAH MENENGAH KEBANGSAAN ...).

## Gaps / caveats
- Data vintage is Jun 2022; phone numbers, names or PPD assignments may have changed, and about 2 Selangor schools opened 2023-2025 are missing (not identifiable by name from public sources found).
- SMJK classification is by name match to Wikipedia; KPM itself codes them SMK.
- The official moe.gov.my xlsx should be re-downloaded manually (browser) when a newer release (SMKA list 2023 is also listed there) is needed.
