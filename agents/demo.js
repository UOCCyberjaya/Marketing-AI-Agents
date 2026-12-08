// agents/demo.js - data contoh bila tiada kunci API (mod demo). Struktur sama seperti output sebenar.
import { todayISO } from "../lib/store.js";

const brandOf = (p) => p.brand || "Jenama Anda";

export function demoResearch(profile) {
  const b = brandOf(profile);
  return {
    summary: `(DEMO) Minggu ini pengguna ${profile.location || "Malaysia"} banyak mencari tawaran hujung tahun dan kandungan "behind the scenes". Format video pendek 15-30 saat dengan hook soalan paling banyak dikongsi. ${b} boleh menumpang trend "sebelum/selepas" dan ulasan jujur pelanggan.`,
    trends: [
      { title: "Video 'Hari dalam hidup' pemilik perniagaan kecil", why_it_matters: "Membina kepercayaan; audiens suka wajah sebenar di sebalik jenama.", source: "TikTok Creative Center (demo)" },
      { title: "Promosi hujung tahun & bundle", why_it_matters: "Carian 'promo Disember' naik; pembeli bandingkan harga sebelum beli.", source: "Google Trends (demo)" },
      { title: "Ulasan jujur pelanggan (UGC)", why_it_matters: "Kadar simpan & kongsi tinggi, kos pengeluaran rendah.", source: "Meta Insights (demo)" }
    ],
    search_queries: [
      { query: `${(profile.products || "produk").split(",")[0].trim()} murah ${profile.location || "Malaysia"}`, intent: "beli" },
      { query: `${(profile.products || "produk").split(",")[0].trim()} review`, intent: "banding" },
      { query: "promo hujung tahun 2026", intent: "cari tawaran" }
    ],
    competitor_moves: ["Pesaing utama jalankan giveaway kolaborasi dengan 2 micro-influencer.", "Pesaing B naikkan kekerapan Reels kepada 5 kali seminggu."],
    opportunities: ["Bundle 'Beli 2 Jimat 15%' untuk tempoh 7 hari.", "Siri video 3 bahagian: masalah -> cara kami buat -> hasil pelanggan.", "Balas komen dengan video pendek (reply-with-video)."],
    hooks: ["Jangan beli sebelum tengok ini...", "3 kesilapan orang buat bila pilih ...", "Kami cuba trend ini selama 7 hari, ini hasilnya"],
    avoid: ["Jangan guna muzik berhak cipta tanpa lesen untuk iklan berbayar.", "Elak janji hasil yang tak boleh dibuktikan."]
  };
}

export function demoPlan(profile, research) {
  const b = brandOf(profile);
  const ads = Math.round((profile.monthlyAdsBudgetRM || 1500) / 4);
  return {
    week_start: todayISO(),
    theme: `${b}: Jujur & Dekat Dengan Pelanggan`,
    goal: "Naikkan jangkauan organik 20% dan dapat 30 pertanyaan WhatsApp minggu ini.",
    kpis: [{ name: "Tontonan video", target: "15,000" }, { name: "Pertanyaan WhatsApp", target: "30" }, { name: "Kos setiap pertanyaan (iklan)", target: "< RM8" }],
    pillars: ["Di sebalik tabir", "Bukti pelanggan", "Tawaran minggu ini"],
    schedule: [
      { day: "Isnin", platform: "TikTok", format: "Video 20s", idea: "Hook: 'Jangan beli sebelum tengok ini' - tunjuk cara kami pilih bahan.", cta: "Komen 'INFO' untuk harga" },
      { day: "Selasa", platform: "Instagram", format: "Carousel", idea: "3 kesilapan biasa pelanggan + cara elak.", cta: "Simpan untuk rujukan" },
      { day: "Rabu", platform: "TikTok", format: "Video 30s", idea: "Ulasan jujur pelanggan (UGC).", cta: "DM untuk cuba" },
      { day: "Khamis", platform: "Facebook", format: "Poster + teks", idea: "Bundle Beli 2 Jimat 15% (7 hari).", cta: "Klik WhatsApp" },
      { day: "Jumaat", platform: "Instagram", format: "Reels", idea: "Sehari dalam hidup pemilik " + b + ".", cta: "Follow untuk siri penuh" },
      { day: "Sabtu", platform: "TikTok", format: "Video 15s", idea: "Balas komen popular dengan video.", cta: "Tanya apa saja" },
      { day: "Ahad", platform: "Semua", format: "Story", idea: "Rekap minggu + pengumuman tawaran tamat esok.", cta: "Last call" }
    ],
    budget: { ads_rm: ads, note: `RM${ads} untuk boost 2 video terbaik + 1 iklan bundle.` },
    big_decisions: [
      { title: "Kolaborasi micro-influencer", detail: "Dua pencipta tempatan (5k-20k pengikut), bayaran produk + RM300 seorang.", amount_rm: 600, needs_owner: true }
    ],
    brief_for_content: `Nada: ${profile.tone}. Setiap video mula dengan hook dalam 2 saat pertama. Tunjuk wajah sebenar. Satu CTA sahaja setiap pos. Guna hook dari research: ${(research?.hooks || []).slice(0, 2).join(" / ")}.`,
    brief_for_ads: "Potong iklan dari video organik yang dapat >2x purata tontonan. Sasaran: 25-45 tahun, radius 25km. Hentikan iklan yang CPL > RM12 selepas RM60 dibelanjakan.",
    manager_note: "(DEMO) Pelan ini dijana dari data contoh. Masukkan kunci API untuk pelan sebenar."
  };
}

export function demoContent(profile, plan, date) {
  const b = brandOf(profile);
  const dayNames = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  const dn = dayNames[new Date(date + "T00:00:00").getDay()];
  const slot = (plan?.schedule || []).find((s) => s.day === dn) || { platform: "TikTok", format: "Video 20s", idea: "Di sebalik tabir", cta: "Komen INFO" };
  return {
    date,
    focus: `${dn}: ${slot.idea}`,
    posts: [
      { platform: slot.platform, format: slot.format, hook: "Jangan beli sebelum tengok ini...", caption: `Ramai tak tahu: ${slot.idea} Kami di ${b} buat cara lama, sebab kualiti tak boleh dipercepat. ${slot.cta}!`, hashtags: ["#" + b.replace(/\s+/g, ""), "#fyp", "#malaysia", "#sokonglokal"], cta: slot.cta, best_time: "12:30 atau 20:30" },
      { platform: "Instagram", format: "Story", hook: "Teka apa yang kami buat hari ini?", caption: "Poll: A) Produk baru  B) Promo  C) Dua-dua", hashtags: [], cta: "Undi sekarang", best_time: "18:00" }
    ],
    shot_list: [
      { id: "S1", scene: "Hook: pemilik pandang kamera, tunjuk produk dekat", shot_type: "Close-up, pegang tangan", duration_s: 3, props: "Produk utama", talent: "Pemilik", notes: "Cakap hook dalam 2 saat pertama, cahaya dari tingkap" },
      { id: "S2", scene: "Proses: tangan sedang bekerja / menyediakan", shot_type: "Top-down", duration_s: 8, props: "Alat kerja, meja bersih", talent: "Staf", notes: "Rakam 3 klip pendek, pilih yang paling kemas" },
      { id: "S3", scene: "Hasil akhir + reaksi pelanggan", shot_type: "Medium shot", duration_s: 6, props: "Produk siap", talent: "Pelanggan / staf", notes: "Minta izin pelanggan sebelum rakam" },
      { id: "S4", scene: "CTA: tunjuk cara order (WhatsApp di skrin)", shot_type: "Screen record / close-up telefon", duration_s: 3, props: "Telefon", talent: "-", notes: "Letak teks besar CTA" }
    ],
    poster_briefs: [
      { title: "Bundle Beli 2 Jimat 15%", headline: "Beli 2, Jimat 15%", subheadline: "7 hari sahaja - tamat Ahad ini", visual_direction: "Produk di tengah, latar warna jenama, lencana '7 HARI' di penjuru, nombor WhatsApp besar di bawah", size: "1080x1350 (IG/FB) & 1080x1920 (Story)" }
    ],
    creator_tips: ["Rakam menegak 9:16, 1080p.", "Buka app, ikut shot list dari S1 ke S4, tandakan selesai.", "Hantar klip mentah ke folder hari ini; ejen Ads akan cadangkan potongan iklan."]
  };
}

export function demoAds(profile, plan, metrics) {
  const spend = metrics.reduce((a, m) => a + (Number(m.spend_rm) || 0), 0);
  const leads = metrics.reduce((a, m) => a + (Number(m.leads) || 0), 0);
  const cpl = leads ? (spend / leads).toFixed(2) : "-";
  return {
    ad_cuts: [
      { name: "Hook Jujur 15s", source_shot_ids: ["S1", "S3", "S4"], length_s: 15, hook: "Jangan beli sebelum tengok ini...", script: "S1 hook (3s) -> S3 reaksi pelanggan (8s) -> S4 CTA WhatsApp (4s). Teks besar, sari kata automatik.", cta: "WhatsApp sekarang", platform: "TikTok + Reels", audience: "25-45, radius 25km, minat berkaitan produk" },
      { name: "Proses 20s", source_shot_ids: ["S2", "S3", "S4"], length_s: 20, hook: "Kualiti tak boleh dipercepat", script: "S2 proses (10s) -> S3 hasil (6s) -> S4 CTA (4s).", cta: "Komen INFO", platform: "Facebook", audience: "Retarget penonton video 50%+" }
    ],
    results_check: {
      summary: metrics.length ? `${metrics.length} rekod metrik. Belanja RM${spend.toFixed(2)}, ${leads} pertanyaan, CPL RM${cpl}.` : "(DEMO) Belum ada metrik dimasukkan. Pencipta kandungan boleh masukkan tontonan/belanja di tab Pencipta.",
      verdict: metrics.length ? (leads && spend / leads <= 12 ? "Teruskan - CPL dalam sasaran" : "Perhatian - CPL melebihi sasaran atau tiada lead") : "Tiada data",
      actions: ["Boost video dengan tontonan tertinggi selama 2 hari (RM20/hari).", "Hentikan iklan yang CPL > RM12 selepas RM60.", "Uji 2 hook berbeza pada audiens yang sama."]
    },
    budget_recommendation: { daily_rm: 25, total_rm: 50, reason: "2 hari ujian kecil sebelum naikkan bajet pada potongan yang menang." },
    big_decisions: [
      { title: "Naikkan bajet iklan bundle", detail: "Jika CPL < RM8 selepas 2 hari, naikkan kepada RM80/hari untuk 5 hari.", amount_rm: 400, needs_owner: true }
    ]
  };
}
