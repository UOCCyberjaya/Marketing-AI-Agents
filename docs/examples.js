// examples.js - contoh hasil untuk setiap ejen AI (ikut SCHEMAS dalam prompts.js).
// Dipaparkan melalui butang "Contoh hasil" di halaman ejen supaya staf nampak rupa jawapan yang baik.
// Contoh sahaja: tiada tuntutan angka (ranking, kebolehpekerjaan, biasiswa) dan tidak disimpan sebagai data.
"use strict";
window.AI_EXAMPLES = {
  ideas: {
    "summary": "Contoh: AI mencari trend TikTok dan Instagram minggu ini di web, ditambah nota pasukan. Vlog kehidupan pelajar dan soal-jawab ringkas paling sesuai untuk lepasan sekolah; poster bertulis banyak kurang berkesan.",
    "trending": [
      {
        "platform": "TikTok",
        "type": "Format",
        "name": "POV hari pertama di universiti",
        "why_relevant": "Lepasan sekolah suka melihat gambaran sebenar kehidupan kampus sebelum memilih",
        "source": "TikTok Creative Center (contoh)"
      },
      {
        "platform": "TikTok",
        "type": "Lagu",
        "name": "Lagu santai trending minggu ini (semak Creative Center)",
        "why_relevant": "Sesuai untuk vlog kampus tanpa dialog",
        "source": "TikTok Creative Center > Lagu trending (contoh)"
      },
      {
        "platform": "Instagram",
        "type": "Format",
        "name": "Carousel tip 'simpan untuk nanti'",
        "why_relevant": "Ibu bapa dan pelajar menyimpan post panduan untuk rujukan",
        "source": "Instagram Reels/Explore (contoh)"
      }
    ],
    "patterns": [
      {
        "pattern": "Vlog 'sehari sebagai pelajar' 20-35 saat",
        "evidence": "3 daripada 5 post teratas ialah Reels vlog pelajar, purata 2.4x interaksi berbanding poster",
        "source": "Pesaing @contoh.uni dan akaun kita"
      },
      {
        "pattern": "Hook soalan pada saat pertama",
        "evidence": "Post bermula dengan soalan (cth. 'Belum pasti nak sambung ke mana?') mendapat komen 3x lebih banyak",
        "source": "Hashtag #sambungbelajar"
      },
      {
        "pattern": "Carousel tip praktikal yang boleh disimpan",
        "evidence": "Carousel '5 perkara sebelum pilih program' antara post paling banyak komen minggu ini",
        "source": "Pesaing @contoh.kolej"
      }
    ],
    "ideas": [
      {
        "title": "Sehari di UoC: pelajar tahun 1",
        "platform": "TikTok / Reels",
        "format": "Vlog 30s",
        "hook": "Jom ikut saya sehari di kampus",
        "angle": "Suasana santai dan kemudahan sebenar, bukan iklan",
        "why_it_works": "Format vlog pelajar paling tinggi interaksi dalam data",
        "inspired_by": "Corak vlog pelajar (pesaing + akaun kita)"
      },
      {
        "title": "Pensyarah jawab soalan lepasan sekolah",
        "platform": "Instagram Reels",
        "format": "Soal-jawab 45s",
        "hook": "Soalan paling kerap kami terima minggu ini",
        "angle": "Pakar UoC menjawab dengan tenang dan jelas",
        "why_it_works": "Post soal-jawab mendapat komen paling banyak",
        "inspired_by": "Hashtag #sambungbelajar"
      },
      {
        "title": "5 perkara sebelum pilih program",
        "platform": "Instagram",
        "format": "Carousel 6 slaid",
        "hook": "Simpan post ini untuk nanti",
        "angle": "Panduan neutral yang membantu, bukan jualan",
        "why_it_works": "Carousel tip banyak disimpan dan dikongsi",
        "inspired_by": "Pesaing @contoh.kolej (diadaptasi, bukan disalin)"
      }
    ],
    "hashtags": [
      "#UoC",
      "#UniversityofCyberjaya",
      "#SehariDiUoC",
      "#SambungBelajar",
      "#OpenDayUoC"
    ],
    "best_times": [
      "Isnin-Khamis 20:30-22:00",
      "Sabtu 11:00-13:00"
    ],
    "avoid": [
      "Jangan guna isu kebocoran SPM 2026, hashtag berkaitan, atau menyindir calon dan KPM",
      "Jangan salin post pesaing; ambil corak, bukan kandungan",
      "Elakkan poster dengan teks panjang"
    ]
  },
  research: {
    summary: "Minggu ini lepasan SPM dan ibu bapa aktif mencari maklumat pilihan selepas SPM, yuran dan lawatan kampus. Format yang paling banyak ditonton ialah video 'sehari dalam hidup' pelajar sebenar dan soal jawab ringkas. (Contoh: sahkan setiap trend dengan carian sebenar sebelum digunakan.)",
    trends: [
      { title: "Video 'A day in my life' pelajar universiti", why_it_matters: "Bakal pelajar mahu lihat suasana sebenar kampus, bukan iklan. Sesuai untuk siri 'Sehari di UoC'.", source: "TikTok, carian #dayinmylife #studentlife" },
      { title: "Ibu bapa bertanya tentang kos dan bantuan kewangan", why_it_matters: "Ibu bapa banyak membuat keputusan. Kandungan yang menjawab soalan kos dengan jujur membina kepercayaan.", source: "Kumpulan Facebook ibu bapa lepasan SPM" },
      { title: "Skit lucu 'Mak ayah tanya'", why_it_matters: "Format skit mudah dikongsi dan mengundang komen daripada pelajar serta ibu bapa.", source: "TikTok dan Instagram Reels" },
      { title: "Senarai semak sebelum pilih universiti", why_it_matters: "Carousel senarai semak disimpan (save) dan dikongsi, baik untuk jangkauan organik.", source: "Instagram carousel pendidikan" }
    ],
    search_queries: [
      { query: "universiti swasta terbaik di Selangor", intent: "Bandingkan pilihan" },
      { query: "kursus selepas SPM yang ada peluang kerja", intent: "Pilih program" },
      { query: "yuran universiti cyberjaya", intent: "Semak kos" },
      { query: "open day universiti Disember 2026", intent: "Lawat kampus" },
      { query: "boleh guna PTPTN di universiti swasta", intent: "Bantuan kewangan" }
    ],
    competitor_moves: [
      "Beberapa universiti swasta di Lembah Klang sedang menjalankan iklan Open Day dengan video pelajar dan borang pendaftaran ringkas.",
      "Ada yang menggunakan siaran langsung TikTok untuk sesi soal jawab bersama kaunselor."
    ],
    opportunities: [
      "Siri 'Sehari di UoC' bersama pelajar sukarela, terbit Rabu hingga Sabtu.",
      "Carousel 'Soalan yang mak ayah selalu tanya' dengan jawapan ringkas dan pautan pertanyaan.",
      "Siaran langsung soal jawab 30 minit bersama kaunselor pendidikan sebelum Open Day."
    ],
    hooks: [
      "Belum pasti nak sambung belajar ke mana? Jom tengok sehari di UoC.",
      "Soalan nombor satu mak ayah tanya bila anak nak masuk universiti...",
      "3 perkara saya harap saya tahu sebelum pilih universiti.",
      "Ini rupa sebenar kelas kami, tanpa skrip.",
      "Lepas SPM, apa langkah pertama?"
    ],
    avoid: [
      "Tuntutan angka (ranking, kadar kebolehpekerjaan, jumlah biasiswa) tanpa pengesahan rasmi.",
      "Mengaitkan kandungan dengan isu atau kontroversi peperiksaan SPM.",
      "Video yang terlalu korporat dan berskrip; penonton cepat skrol."
    ]
  },

  plan: {
    week_start: "2026-12-07",
    theme: "Kenali UoC dari mata pelajar",
    goal: "Tambah pertanyaan dan pendaftaran Open Day daripada lepasan SPM/STPM dan ibu bapa di Lembah Klang.",
    kpis: [
      { name: "Pendaftaran / pertanyaan Open Day", target: "Tetapkan selepas minggu pertama (garis dasar)" },
      { name: "Kadar tonton video (3 saat)", target: "Pantau dan banding antara kreatif" },
      { name: "Kos setiap pertanyaan (iklan)", target: "Di bawah RM15 jika boleh" }
    ],
    pillars: ["Kehidupan pelajar sebenar", "Jawapan untuk ibu bapa", "Panduan selepas SPM", "Jemputan Open Day"],
    schedule: [
      { day: "Isnin", platform: "Instagram", format: "Carousel", idea: "Senarai semak 5 perkara sebelum pilih universiti", cta: "Simpan & kongsi" },
      { day: "Selasa", platform: "Semua", format: "Penggambaran", idea: "Rakam 'Sehari di UoC' bersama 2-3 pelajar + 5 klip jawapan", cta: "-" },
      { day: "Rabu", platform: "TikTok", format: "Video 25-40s", idea: "'Sehari di UoC' episod 1", cta: "Daftar Open Day (pautan di bio)" },
      { day: "Khamis", platform: "Instagram Reels", format: "Video 15s", idea: "Pelajar jawab: apa yang paling disukai di UoC", cta: "Tanya kami di DM" },
      { day: "Jumaat", platform: "TikTok", format: "Skit", idea: "'Mak ayah tanya' - soalan kos dan jarak", cta: "Komen soalan anda" },
      { day: "Sabtu", platform: "Facebook", format: "Video + teks", idea: "Jemputan Open Day untuk ibu bapa", cta: "Daftar Open Day" },
      { day: "Ahad", platform: "TikTok", format: "Kompilasi", idea: "Ringkasan minggu: momen terbaik pelajar", cta: "Ikuti untuk episod seterusnya" }
    ],
    budget: { ads_rm: 300, note: "RM225 untuk kreatif utama 'Sehari di UoC', RM75 untuk menguji kreatif kedua. Mula selepas video diterbitkan." },
    big_decisions: [
      { title: "Lengkapkan profil perniagaan dan fokus program", detail: "Ejen perlukan program utama, audiens dan USP supaya kandungan lebih tepat.", amount_rm: 0, needs_owner: true },
      { title: "Kerjasama dengan pencipta kandungan pelajar", detail: "Cadangan 1-2 pencipta kandungan pelajar untuk video Open Day. Perlu kelulusan bajet.", amount_rm: 500, needs_owner: true }
    ],
    brief_for_content: "Fokus pada pelajar sebenar bercakap dengan perkataan sendiri. Tiada skrip panjang, tiada tuntutan angka. Setiap video tamat dengan jemputan Open Day.",
    brief_for_ads: "Bajet minggu ini RM300. Objektif Traffic/Lead ke halaman Open Day. Sasaran lepasan SPM/STPM 17-19 tahun dan ibu bapa 25-55 tahun di Lembah Klang. Mula mengumpul audiens penonton video untuk retargeting minggu depan.",
    manager_note: "Minggu pertama ialah minggu ujian. Kumpul data, jangan naikkan bajet sebelum nampak kreatif mana yang berkesan."
  },

  content: {
    date: "2026-12-09",
    focus: "Terbitkan 'Sehari di UoC' episod 1 di TikTok daripada rakaman Selasa.",
    posts: [
      {
        platform: "TikTok", format: "Video 30s",
        hook: "Belum pasti nak sambung belajar ke mana? Jom tengok sehari di UoC, tanpa skrip.",
        caption: "Ini rupa sebenar sehari di Universiti Cyberjaya, terus dari pelajar kami. Kelas, makmal, lepak dengan kawan. Nak tengok sendiri? Jom datang Open Day! Pautan di bio.",
        hashtags: ["#UniversitiCyberjaya", "#SehariDiUoC", "#LepasSPM", "#StudentLife", "#OpenDay"],
        cta: "Daftar Open Day (pautan di bio)", best_time: "8.30 malam"
      },
      {
        platform: "Instagram Stories", format: "3 slaid",
        hook: "Episod baharu dah keluar!",
        caption: "Slaid 1: potongan 5 saat video. Slaid 2: undian 'Nak tengok episod makmal?'. Slaid 3: pelekat pautan Open Day.",
        hashtags: ["#UoC"], cta: "Tekan pelekat pautan", best_time: "9.00 malam"
      }
    ],
    shot_list: [
      { id: "S1", scene: "Ambil semula hook jika rakaman Selasa kurang jelas", shot_type: "Close-up, kamera depan", duration_s: 4, props: "Mikrofon klip", talent: "Pelajar utama", notes: "Cahaya dari depan, elak latar bising" },
      { id: "S2", scene: "Suasana kampus pagi untuk penutup", shot_type: "Wide, statik", duration_s: 4, props: "-", talent: "-", notes: "Pegang telefon mendatar 2 saat sebelum mula" },
      { id: "S3", scene: "Rakaman skrin halaman Open Day", shot_type: "Rakaman skrin", duration_s: 5, props: "Telefon", talent: "-", notes: "Tunjuk butang daftar dengan jelas" }
    ],
    video_scripts: [
      {
        title: "Sehari di UoC - episod 1", platform: "TikTok", length_s: 30,
        hook: "Belum pasti nak sambung belajar ke mana? Jom tengok sehari di UoC, tanpa skrip.",
        scenes: [
          { time: "0-4s", shot_id: "S1", visual: "Pelajar bercakap terus ke kamera di depan bangunan kampus", on_screen_text: "Sehari di UoC 🎒", voiceover: "Belum pasti nak sambung belajar ke mana? Jom ikut saya hari ni." },
          { time: "4-12s", shot_id: "S2", visual: "Pelajar berjalan masuk kampus, potongan pantas ke kelas", on_screen_text: "8.30 pagi: kelas pertama", voiceover: "Pagi-pagi dah mula kelas, tapi suasananya santai." },
          { time: "12-20s", shot_id: "S2", visual: "Makmal / ruang amali dan lepak di kafe bersama rakan", on_screen_text: "Amali + lepak dengan geng", voiceover: "Lepas amali, kami lepak makan sama-sama." },
          { time: "20-26s", shot_id: "S3", visual: "Rakaman skrin halaman Open Day, zoom ke butang daftar", on_screen_text: "Nak tengok sendiri? Open Day!", voiceover: "Kalau nak rasa sendiri, datang Open Day." },
          { time: "26-30s", shot_id: "S1", visual: "Pelajar senyum dan tunjuk ke bawah (pautan)", on_screen_text: "Pautan di bio 👇", voiceover: "Jumpa kat kampus!" }
        ],
        music: "Lagu trending yang ceria dan perlahan (volume rendah supaya suara jelas)",
        edit_notes: "Potong setiap 2-3 saat, sari kata besar di tengah, warna cerah. Elak teks panjang. Pastikan rakaman keizinan pelajar ada.",
        master_file: "Simpan versi tanpa sari kata dan tanpa muzik sebagai fail asal. Versi itu akan digunakan semula untuk Instagram Reels dan Facebook esok dengan kapsyen yang disesuaikan (disediakan pada hari siaran)."
      }
    ],
    poster_briefs: [
      { title: "Poster Open Day", headline: "Jom Kenali UoC", subheadline: "Open Day - lawat kampus, jumpa pensyarah dan pelajar", visual_direction: "Foto pelajar senyum di kampus, warna ungu-merah jambu UoC, ruang jelas untuk kod QR", size: "1080x1350 (Instagram)" }
    ],
    creator_tips: [
      "Mulakan dengan wajah pelajar dalam 1 saat pertama.",
      "Letak sari kata besar; ramai menonton tanpa bunyi.",
      "Pastikan rakaman keizinan setiap pelajar ada sebelum diterbitkan."
    ]
  },

  ads: {
    ad_cuts: [
      {
        name: "Sehari di UoC - versi 15s",
        source_shot_ids: ["2026-12-09/S1", "2026-12-09/S2", "2026-12-09/S3"],
        length_s: 15,
        hook: "Belum pasti nak sambung belajar ke mana?",
        script: "0-4s: Pelajar sebut hook ke kamera (S1), sari kata besar. 4-8s: Suasana kampus pagi (S2). 8-13s: Rakaman skrin halaman Open Day (S3), teks 'Tengok sendiri di Open Day'. 13-15s: Logo UoC + 'Daftar sekarang'.",
        cta: "Daftar Open Day", platform: "TikTok, Instagram Reels", audience: "Lepasan SPM/STPM 17-19 tahun, Lembah Klang dan Selangor"
      },
      {
        name: "Jemputan ibu bapa - versi 20s",
        source_shot_ids: ["2026-12-09/S2", "2026-12-09/S3"],
        length_s: 20,
        hook: "Anak baru habis SPM? Jom lawat kampus bersama.",
        script: "0-6s: Suasana kampus (S2) dengan teks 'Lawat kampus sebelum buat keputusan'. 6-16s: Halaman Open Day (S3), sorot tarikh dan butang daftar. 16-20s: Logo UoC + 'Daftar Open Day'.",
        cta: "Daftar Open Day", platform: "Facebook", audience: "Ibu bapa 35-55 tahun, Lembah Klang dan Selangor"
      }
    ],
    results_check: {
      summary: "Contoh: dalam 2 hari, video 'Sehari di UoC' mendapat kadar tonton 3 saat yang baik dan beberapa pertanyaan, manakala versi Facebook untuk ibu bapa mendapat klik tetapi sedikit pendaftaran.",
      verdict: "Teruskan kreatif pelajar di TikTok. Tukar hook versi ibu bapa sebelum tambah bajet.",
      actions: [
        "Pindah lebih bajet ke 'Sehari di UoC - versi 15s' kerana kos setiap pertanyaan lebih rendah.",
        "Uji hook baharu untuk ibu bapa: 'Soalan nombor satu mak ayah tanya...'.",
        "Masukkan metrik harian di tab Pencipta supaya semakan seterusnya lebih tepat."
      ]
    },
    budget_recommendation: { daily_rm: 40, total_rm: 80, reason: "Dalam had RM300 seminggu: RM30 sehari untuk kreatif pelajar dan RM10 sehari untuk ujian hook ibu bapa." },
    big_decisions: [
      { title: "Iklan Open Day hujung minggu RM500", detail: "Jika kreatif pelajar terus berprestasi, cadang RM500 tambahan untuk 3 hari sebelum Open Day. Melebihi pelan mingguan, perlu kelulusan Owner.", amount_rm: 500, needs_owner: true }
    ]
  }
};
