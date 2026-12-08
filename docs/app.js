// app.js - Marketing Flow · AI Agents (laman web). Vanilla JS, tanpa rangka kerja.
// Backend: Google Apps Script (gas/Code.gs) dipanggil melalui fetch POST JSON {action, payload, token} ke API_URL,
// atau google.script.run.api(...) bila halaman ini dilayan oleh Apps Script sendiri (Index.html).
// Segmen: 1 Sekolah (SMK KL/Selangor; Swasta & Antarabangsa), 2 Sponsorship, 3 Agensi, 4 Sekolah Terpilih; + AI Marketing flow.
"use strict";
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var TOKEN = localStorage.getItem("mk_token") || "";
var S = null;                 // keadaan dari pelayan (state)
var SEGD = {};                // data segmen {kind: rows}
var BUSY = {};                // ejen yang sedang dijalankan dari peranti ini {agent: mulaMs}
var view = "home", sub = null;
var segUI = {};               // {kind: {q, f:{}, limit}}
var creatorDate = null;
var refreshTimer = null;
var AGENTS = { research: { step: "01", name: "Research" }, manager: { step: "02", name: "Marketing manager" }, content: { step: "03", name: "Content" }, ads: { step: "05", name: "Ads" } };
var DAYS = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
var NEGERI = ["WP Kuala Lumpur", "Selangor", "WP Putrajaya", "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis", "Pulau Pinang", "Sabah", "Sarawak", "Terengganu", "WP Labuan", "Persekutuan"];
var STATUS_TERPILIH = ["Dicadang", "Dihubungi", "Lawatan", "MoU", "Aktif", "Tidak berjaya"];

// ---------- util ----------
function toast(msg, bad) {
  var t = $("#toast"); t.textContent = msg; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false;
  clearTimeout(t._t); t._t = setTimeout(function () { t.hidden = true; }, bad ? 4200 : 2600);
}
function api(action, payload) {
  payload = payload || {};
  if (window.google && google.script && google.script.run) {
    return new Promise(function (resolve, reject) {
      google.script.run.withSuccessHandler(resolve).withFailureHandler(function (e) { reject(new Error((e && e.message) || String(e))); }).api(action, payload, TOKEN);
    });
  }
  return fetch(API_URL, { method: "POST", body: JSON.stringify({ action: action, payload: payload, token: TOKEN }), headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow" })
    .then(function (r) { return r.json(); })
    .then(function (j) { if (!j.ok) throw new Error(j.error || "ralat"); return j.data; });
}
function cget(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function cset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function fmtTime(iso) {
  if (!iso) return "-";
  var d = new Date(iso); if (isNaN(d)) return String(iso);
  return d.toLocaleDateString("ms-MY", { day: "2-digit", month: "short" }) + " " + d.toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" });
}
function rm(n) { return "RM" + (Number(n) || 0).toLocaleString("ms-MY"); }
function first(name) { return String(name || "").split(" ")[0]; }
function roleLabel(r) { return { admin: "Admin", owner: "Owner / PIC", manager: "Pengurus", creator: "Pencipta" }[r] || r; }
function canManage() { return S && S.user && (S.user.role === "admin" || S.user.role === "owner" || S.user.role === "manager"); }
function canApprove() { return S && S.user && (S.user.role === "admin" || S.user.role === "owner"); }
function copy(text) {
  var done = function () { toast("Disalin"); };
  var fb = function () { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Tidak dapat salin", true); } document.body.removeChild(ta); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fb); else fb();
}
function linkify(u) { u = String(u || "").trim(); if (!u) return ""; if (!/^https?:\/\//i.test(u)) u = "https://" + u; return u; }
function telHref(t) { return "tel:" + String(t || "").replace(/[^+\d]/g, ""); }
function greeting() { var h = new Date().getHours(); return h < 12 ? "Selamat pagi" : h < 15 ? "Selamat tengah hari" : h < 19 ? "Selamat petang" : "Selamat malam"; }

// ---------- modal & sheet ----------
function openModal(html, mount) {
  var m = $("#modal"); $("#modalCard").innerHTML = '<button class="close" data-close>✕</button>' + html; m.hidden = false; document.body.style.overflow = "hidden";
  if (mount) mount($("#modalCard"));
}
function closeModal() { $("#modal").hidden = true; document.body.style.overflow = ""; }
function openSheet(html, mount) { $("#sheetBody").innerHTML = html; $("#sheet").hidden = false; if (mount) mount($("#sheetBody")); }
function closeSheet() { $("#sheet").hidden = true; }
document.addEventListener("click", function (e) {
  if (e.target.closest("[data-close]") || e.target.classList.contains("modal-bg")) closeModal();
  if (e.target.classList.contains("sheet-bg")) closeSheet();
  var c = e.target.closest("[data-copy]"); if (c) copy(c.getAttribute("data-copy"));
  var g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); closeSheet(); closeModal(); go(g.getAttribute("data-go"), g.getAttribute("data-sub")); }
  var r = e.target.closest("[data-run]"); if (r) runAgent(r.getAttribute("data-run"), r.getAttribute("data-then"));
  var d = e.target.closest("[data-decide]"); if (d) decide(d.getAttribute("data-id"), d.getAttribute("data-decide"));
  var m = e.target.closest("[data-delmetric]"); if (m) delMetric(m.getAttribute("data-delmetric"));
  var pk = e.target.closest("[data-pick]"); if (pk) pickTerpilih(pk.getAttribute("data-pick"));
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeModal(); closeSheet(); } });

// ---------- navigasi ----------
var NAV = [
  { id: "home", label: "Utama", ic: "⌂", group: "" },
  { id: "sekolah", label: "Sekolah", ic: "🏫", group: "Segmen" },
  { id: "sponsorship", label: "Sponsorship", ic: "🎓", group: "Segmen" },
  { id: "agensi", label: "Agensi", ic: "🏛️", group: "Segmen" },
  { id: "terpilih", label: "Sekolah Terpilih", ic: "⭐", group: "Segmen" },
  { id: "flow", label: "AI Marketing", ic: "🤖", group: "AI Marketing" },
  { id: "creator", label: "Pencipta", ic: "🎬", group: "AI Marketing" },
  { id: "owner", label: "Kelulusan", ic: "✓", group: "AI Marketing", badge: true },
  { id: "settings", label: "Tetapan", ic: "⚙️", group: "Sistem", manage: true }
];
var BOTTOM = ["home", "sekolah", "sponsorship", "agensi", "terpilih"];
var TITLES = { home: "Utama", sekolah: "Sekolah", sponsorship: "Sponsorship", agensi: "Agensi Kerajaan & Swasta", terpilih: "Sekolah Terpilih", flow: "AI Marketing", research: "01 · Research", plan: "02 · Marketing manager", content: "03 · Content", creator: "04 · Content creator", ads: "05 · Ads", owner: "06 · Kelulusan Owner", settings: "Tetapan" };
function pendingCount() { return S ? S.approvals.filter(function (a) { return a.status === "pending"; }).length : 0; }
function navHtml(cls) {
  var out = "", grp = null, pend = pendingCount();
  NAV.forEach(function (n) {
    if (n.manage && !canManage()) return;
    if (cls === "side" && n.group !== grp) { grp = n.group; if (grp) out += '<div class="caps group">' + grp + "</div>"; }
    var active = view === n.id || (n.id === "flow" && ["research", "plan", "content", "ads"].indexOf(view) >= 0);
    out += '<button data-go="' + n.id + '" class="' + (active ? "active" : "") + '"><span class="ic">' + n.ic + "</span><span>" + n.label + "</span>" + (n.badge && pend ? '<span class="count">' + pend + "</span>" : "") + "</button>";
  });
  return out;
}
function renderNav() {
  $("#sideNav").innerHTML = navHtml("side");
  var pend = pendingCount();
  $("#bottomNav").innerHTML = BOTTOM.map(function (id) { var n = NAV.filter(function (x) { return x.id === id; })[0]; return '<button data-go="' + id + '" class="' + (view === id ? "active" : "") + '"><span class="ic">' + n.ic + "</span>" + n.label.replace("Sekolah Terpilih", "Terpilih") + "</button>"; }).join("");
  $("#topTitle").textContent = TITLES[view] || "";
  var kb = $("#keyBadge");
  if (S) { kb.hidden = false; kb.className = "badge " + (S.hasKey ? "ok" : "warn"); kb.textContent = S.hasKey ? "Claude aktif" : "Kunci API belum dipasang"; }
  $("#userBtn").textContent = S ? first(S.user.name).slice(0, 2).toUpperCase() : "";
  $("#userSide").innerHTML = S ? "<b>" + esc(S.user.name) + "</b>" + roleLabel(S.user.role) + ' · <a href="#" id="logoutSide">keluar</a>' : "";
  var lo = $("#logoutSide"); if (lo) lo.onclick = function (e) { e.preventDefault(); logout(); };
  $("#menuBtn").onclick = function () { openSheet('<div class="menu">' + navHtml("sheet") + "</div>"); };
  $("#userBtn").onclick = function () {
    openSheet('<div style="padding:6px 4px 10px"><b>' + esc(S.user.name) + '</b><div class="muted small">' + esc(S.user.staffId) + " · " + roleLabel(S.user.role) + '</div></div><div class="menu"><button id="shLogout"><span class="ic">⎋</span>Log keluar</button></div>', function (el) { $("#shLogout", el).onclick = logout; });
  };
}
function go(v, s) {
  if (!v) return;
  view = v; sub = s || null;
  var h = "#" + v + (s ? "/" + s : "");
  if (location.hash !== h) history.pushState(null, "", h);
  render();
  window.scrollTo(0, 0);
}
function fromHash() {
  var h = location.hash.replace(/^#/, "").split("/");
  if (h[0] && TITLES[h[0]]) { view = h[0]; sub = h[1] || null; }
}
window.addEventListener("popstate", function () { fromHash(); render(); });

// ---------- log masuk ----------
function showLogin() {
  $("#app").hidden = true; var L = $("#login"); L.hidden = false;
  L.innerHTML = '<div class="login"><div class="logo"><span class="dot"></span><span class="dot teal"></span></div><h1>Marketing Flow · AI Agents</h1><div class="muted small" style="text-align:center">Corporate Marketing, Sponsorship &amp; School</div>' +
    '<label class="f" style="margin-top:18px"><span>Nama</span><select id="loginWho"><option value="">Memuat senarai staf...</option></select></label>' +
    '<label class="f"><span>PIN</span><input type="password" id="loginPin" inputmode="numeric" placeholder="PIN" autocomplete="off"></label>' +
    '<button class="btn primary" id="loginBtn" style="width:100%;min-height:46px">Masuk</button>' +
    '<div class="small muted" style="margin-top:12px;text-align:center">PIN lalai: nombor dalam Staff ID anda (cth. UOC436 → 436).</div></div>';
  var fill = function (list) { $("#loginWho").innerHTML = '<option value="">Pilih nama...</option>' + list.map(function (s) { return '<option value="' + esc(s.staffId) + '">' + esc(s.name) + (s.role !== "creator" ? " (" + roleLabel(s.role) + ")" : "") + "</option>"; }).join(""); };
  var cached = cget("mk_staff"); if (cached) fill(cached);
  api("staffNames").then(function (list) { cset("mk_staff", list); fill(list); }).catch(function (e) { if (!cached) toast("Tidak dapat muat senarai staf: " + e.message, true); });
  var busy = false;
  var doLogin = function () {
    if (busy) return;
    var who = $("#loginWho").value, pin = $("#loginPin").value;
    if (!who || !pin) return toast("Pilih nama dan masukkan PIN", true);
    busy = true; $("#loginBtn").innerHTML = '<i class="spin"></i> Masuk...';
    api("login", { who: who, pin: pin }).then(function (r) {
      TOKEN = r.token; localStorage.setItem("mk_token", TOKEN); start();
    }).catch(function (e) { toast(e.message, true); busy = false; $("#loginBtn").textContent = "Masuk"; });
  };
  $("#loginBtn").onclick = doLogin;
  $("#loginPin").onkeydown = function (e) { if (e.key === "Enter") doLogin(); };
}
function logout() { closeSheet(); TOKEN = ""; localStorage.removeItem("mk_token"); localStorage.removeItem("mk_state"); S = null; clearTimeout(refreshTimer); showLogin(); }

// ---------- muat ----------
function start() {
  $("#login").hidden = true; $("#app").hidden = false;
  var cached = cget("mk_state");
  fromHash();
  if (cached) { S = cached; render(); }
  Object.keys(SEG).forEach(function (k) { var c = cget("mk_seg_" + k); if (c) SEGD[k] = c; });
  load(true);
  Object.keys(SEG).forEach(function (k) { loadSeg(k); });
}
function load(silent) {
  clearTimeout(refreshTimer);
  return api("state").then(function (st) {
    S = st; cset("mk_state", st);
    render();
    refreshTimer = setTimeout(function () { load(true); }, 120000);
  }).catch(function (e) {
    if (/AUTH/.test(e.message)) { logout(); return; }
    if (!silent || !S) toast("Tidak dapat hubungi pelayan: " + e.message, true);
    refreshTimer = setTimeout(function () { load(true); }, 60000);
  });
}
function loadSeg(kind) {
  return api("segList", { kind: kind }).then(function (rows) { SEGD[kind] = rows; cset("mk_seg_" + kind, rows); if (view === kind || view === "home") render(); return rows; })
    .catch(function (e) { if (!/AUTH/.test(e.message)) console.warn(kind, e.message); });
}

// ---------- render ----------
function render() {
  if (!S) return;
  renderNav();
  var fn = { home: renderHome, sekolah: renderSeg, sponsorship: renderSeg, agensi: renderSeg, terpilih: renderSeg, flow: renderFlow, research: renderResearch, plan: renderPlan, content: renderContent, creator: renderCreator, ads: renderAds, owner: renderOwner, settings: renderSettings }[view] || renderHome;
  if (view === "settings" && !canManage()) { view = "home"; fn = renderHome; }
  fn();
}
function backBtn(to, label) { return '<button class="back" data-go="' + to + '">← ' + esc(label || TITLES[to]) + "</button>"; }

// ===== Utama =====
function renderHome() {
  var cnt = function (k, f) { var r = SEGD[k]; if (!r) return "…"; return (f ? r.filter(f) : r).length; };
  var pend = pendingCount();
  var todayPack = S.content && S.content.data.date === S.today ? S.content : null;
  var terp = (SEGD.terpilih || []).slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); }).slice(0, 5);
  $("#main").innerHTML =
    '<div class="hero"><h1>' + greeting() + ", " + esc(first(S.user.name)) + '.</h1><div class="sub">' + esc(S.profile.brand || "Corporate Marketing, Sponsorship & School") + " · " + S.today + "</div></div>" +
    (!S.hasKey && canManage() ? '<div class="panel warn small">Kunci API Anthropic belum dipasang, jadi ejen AI belum boleh dijalankan. <a href="#" data-go="settings" data-sub="claude"><b>Pasang di Tetapan</b></a>.</div>' : "") +
    '<div class="tiles">' +
    '<button class="tile t1" data-go="sekolah" data-sub="smk"><span class="ic">🏫</span><span class="n">' + cnt("sekolah", function (r) { return r.kategori === "SMK"; }) + '</span><span class="l">SMK KL &amp; Selangor</span></button>' +
    '<button class="tile t1" data-go="sekolah" data-sub="swasta"><span class="ic">🏫</span><span class="n">' + cnt("sekolah", function (r) { return r.kategori !== "SMK"; }) + '</span><span class="l">Swasta &amp; Antarabangsa</span></button>' +
    '<button class="tile t2" data-go="sponsorship"><span class="ic">🎓</span><span class="n">' + cnt("sponsorship") + '</span><span class="l">Sponsorship pelajar</span></button>' +
    '<button class="tile t3" data-go="agensi"><span class="ic">🏛️</span><span class="n">' + cnt("agensi") + '</span><span class="l">Agensi kerajaan &amp; swasta</span></button>' +
    "</div>" +
    '<div class="quick">' +
    '<div class="panel"><div class="head"><h2>⭐ Sekolah terpilih</h2><button class="btn sm" data-go="terpilih">Lihat semua (' + cnt("terpilih") + ")</button></div>" +
    (terp.length ? '<ul class="list">' + terp.map(function (r) { return '<li><div class="row between"><div><b>' + esc(r.sekolah) + '</b><div class="small muted">' + esc([r.daerah, r.negeri].filter(Boolean).join(" · ")) + (r.pic_staf ? " · PIC " + esc(r.pic_staf) : "") + '</div></div><span class="status ' + esc(String(r.status).split(" ")[0]) + '">' + esc(r.status || "Dicadang") + "</span></div></li>"; }).join("") + "</ul>" : '<div class="empty small">Belum ada sekolah angkat dipilih. Pilih dari senarai Sekolah atau tambah di tab Sekolah Terpilih.</div>') + "</div>" +
    '<div class="panel"><div class="head"><h2>🤖 AI Marketing</h2><button class="btn sm" data-go="flow">Buka flow</button></div><ul class="list small">' +
    ["research", "manager", "content", "ads"].map(function (a) { return '<li class="row between"><span>' + AGENTS[a].step + " " + AGENTS[a].name + '</span><span class="muted">' + runStatus(a, true) + "</span></li>"; }).join("") +
    '<li class="row between"><span>04 Content creator</span><span class="muted">' + (todayPack ? Object.keys(todayPack.filmed || {}).filter(function (k) { return todayPack.filmed[k]; }).length + "/" + todayPack.data.shot_list.length + " shot dirakam" : "tiada shot list hari ini") + "</span></li>" +
    '<li class="row between"><span>06 Owner</span><span class="' + (pend ? "chip warn" : "muted") + '">' + (pend ? pend + " menunggu kelulusan" : "tiada menunggu") + "</span></li></ul></div>" +
    "</div>";
}

// ===== Segmen (generik) =====
var SEG = {
  sekolah: {
    title: "Sekolah", desc: "Senarai dan maklumat sekolah untuk program outreach. Klik rekod untuk butiran, ubah, atau jadikan sekolah terpilih.",
    subs: [{ id: "smk", label: "SMK KL & Selangor", test: function (r) { return r.kategori === "SMK"; }, def: { kategori: "SMK", negeri: "Selangor" } }, { id: "swasta", label: "Swasta & Antarabangsa", test: function (r) { return r.kategori !== "SMK"; }, def: { kategori: "Antarabangsa", negeri: "Selangor" } }],
    filters: { smk: ["negeri", "daerah", "jenis"], swasta: ["kategori", "negeri", "daerah", "kurikulum"] },
    fields: [{ k: "kategori", l: "Kategori", t: "select", o: ["SMK", "Swasta", "Antarabangsa"] }, { k: "nama", l: "Nama sekolah", req: true }, { k: "kod", l: "Kod sekolah (KPM)" }, { k: "negeri", l: "Negeri", t: "select", o: NEGERI }, { k: "daerah", l: "Daerah / PPD" }, { k: "jenis", l: "Jenis (SMK, SMKA, SBP, SMJK, KV...)" }, { k: "kurikulum", l: "Kurikulum (swasta/antarabangsa)" }, { k: "alamat", l: "Alamat", t: "textarea" }, { k: "poskod", l: "Poskod" }, { k: "telefon", l: "Telefon" }, { k: "emel", l: "Emel" }, { k: "laman", l: "Laman web" }, { k: "nota", l: "Nota pasukan", t: "textarea" }],
    label: "nama", ttl: function (r) { return r.nama; }, sub: function (r) { return [r.daerah, r.negeri].filter(Boolean).join(" · "); }, meta: function (r) { return [r.kategori === "SMK" ? r.jenis || "SMK" : r.kategori, r.kurikulum, r.kod].filter(Boolean); },
    extraBtn: function (r) { return '<button class="btn sm accent" data-pick="' + esc(r.id) + '">⭐ Jadikan sekolah terpilih</button>'; }
  },
  sponsorship: {
    title: "Sponsorship", desc: "Biasiswa, pinjaman dan bantuan untuk pelajar universiti yang terbuka untuk dipohon. Semak syarat dan pautan rasmi sebelum berkongsi dengan pelajar.",
    filters: { all: ["jenis", "peringkat", "ipts_layak"] },
    fields: [{ k: "nama", l: "Nama skim", req: true }, { k: "penaja", l: "Penaja / organisasi" }, { k: "jenis", l: "Jenis", t: "select", o: ["Biasiswa", "Pinjaman", "Pinjaman boleh ubah", "Bantuan", "Zakat"] }, { k: "peringkat", l: "Peringkat (Diploma/Ijazah/...)" }, { k: "terbuka_untuk", l: "Terbuka untuk" }, { k: "syarat", l: "Syarat", t: "textarea" }, { k: "nilai", l: "Nilai / liputan" }, { k: "tempoh_permohonan", l: "Tempoh permohonan" }, { k: "ipts_layak", l: "Pelajar IPTS layak?", t: "select", o: ["Ya", "Tidak", "Tidak pasti"] }, { k: "link", l: "Pautan rasmi" }, { k: "telefon", l: "Telefon" }, { k: "emel", l: "Emel" }, { k: "nota", l: "Nota pasukan", t: "textarea" }],
    label: "nama", ttl: function (r) { return r.nama; }, sub: function (r) { return r.penaja; }, meta: function (r) { return [r.jenis, r.peringkat, r.ipts_layak === "Ya" ? "IPTS layak" : r.ipts_layak === "Tidak" ? "IPTS tidak layak" : "", r.tempoh_permohonan].filter(Boolean); }, webKey: "link"
  },
  agensi: {
    title: "Agensi", desc: "Agensi kerajaan dan swasta berkaitan pendidikan: KPM, KPT, Jabatan Pendidikan Negeri, PPD, Yayasan Negeri, GLC dan persatuan.",
    filters: { all: ["kategori", "negeri"] },
    fields: [{ k: "kategori", l: "Kategori", t: "select", o: ["Kerajaan Persekutuan", "Jabatan Pendidikan Negeri", "Pejabat Pendidikan Daerah", "Yayasan Negeri", "Agensi Kerajaan Lain", "Swasta / NGO / Persatuan"] }, { k: "nama", l: "Nama agensi", req: true }, { k: "negeri", l: "Negeri", t: "select", o: NEGERI }, { k: "peranan", l: "Peranan / kaitan dengan kita", t: "textarea" }, { k: "alamat", l: "Alamat", t: "textarea" }, { k: "telefon", l: "Telefon" }, { k: "emel", l: "Emel" }, { k: "laman", l: "Laman web" }, { k: "pic", l: "PIC di agensi (nama, jawatan)" }, { k: "nota", l: "Nota pasukan", t: "textarea" }],
    label: "nama", ttl: function (r) { return r.nama; }, sub: function (r) { return [r.kategori, r.negeri].filter(Boolean).join(" · "); }, meta: function (r) { return [r.peranan].filter(Boolean); }
  },
  terpilih: {
    title: "Sekolah Terpilih", desc: "Sekolah yang menjadi pilihan kami sebagai sekolah angkat. Staf isi dan kemas kini status di sini.",
    filters: { all: ["status", "negeri", "pic_staf"] },
    fields: [{ k: "sekolah", l: "Nama sekolah", req: true }, { k: "kategori", l: "Kategori", t: "select", o: ["SMK", "Swasta", "Antarabangsa", "Lain"] }, { k: "negeri", l: "Negeri", t: "select", o: NEGERI }, { k: "daerah", l: "Daerah / PPD" }, { k: "alamat", l: "Alamat", t: "textarea" }, { k: "telefon", l: "Telefon sekolah" }, { k: "pic_sekolah", l: "PIC di sekolah (nama, jawatan, no. tel)" }, { k: "pic_staf", l: "PIC kita (staf)" }, { k: "status", l: "Status", t: "select", o: STATUS_TERPILIH }, { k: "program", l: "Program / aktiviti dirancang" }, { k: "catatan", l: "Catatan", t: "textarea" }],
    label: "sekolah", ttl: function (r) { return r.sekolah; }, sub: function (r) { return [r.daerah, r.negeri].filter(Boolean).join(" · ") + (r.pic_staf ? " · PIC " + r.pic_staf : ""); }, meta: function (r) { return [r.program].filter(Boolean); },
    statusKey: "status", noAi: true
  }
};
function segState(kind) {
  if (!segUI[kind]) segUI[kind] = { q: "", f: {}, limit: 60 };
  return segUI[kind];
}
function segRows(kind) {
  var cfg = SEG[kind], ui = segState(kind), rows = SEGD[kind] || [];
  var subCfg = cfg.subs ? (cfg.subs.filter(function (s) { return s.id === sub; })[0] || cfg.subs[0]) : null;
  if (subCfg) rows = rows.filter(subCfg.test);
  var fkeys = cfg.filters[subCfg ? subCfg.id : "all"];
  var base = rows;
  fkeys.forEach(function (k) { if (ui.f[k]) rows = rows.filter(function (r) { return String(r[k] || "") === ui.f[k]; }); });
  if (ui.q) { var q = ui.q.toLowerCase(); rows = rows.filter(function (r) { return Object.keys(r).some(function (k) { return k !== "id" && String(r[k] || "").toLowerCase().indexOf(q) >= 0; }); }); }
  return { rows: rows, base: base, fkeys: fkeys, subCfg: subCfg };
}
function renderSeg() {
  var kind = view, cfg = SEG[kind], ui = segState(kind);
  if (cfg.subs && !sub) sub = cfg.subs[0].id;
  var R = segRows(kind), rows = R.rows;
  var loaded = !!SEGD[kind];
  var opts = function (k) { var seen = {}; R.base.forEach(function (r) { var v = String(r[k] || "").trim(); if (v) seen[v] = (seen[v] || 0) + 1; }); return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); }).map(function (v) { return '<option value="' + esc(v) + '" ' + (ui.f[k] === v ? "selected" : "") + ">" + esc(v) + " (" + seen[v] + ")</option>"; }).join(""); };
  var fLabel = { negeri: "Negeri", daerah: "Daerah", jenis: "Jenis", kategori: "Kategori", kurikulum: "Kurikulum", peringkat: "Peringkat", ipts_layak: "IPTS layak", status: "Status", pic_staf: "PIC staf" };
  $("#main").innerHTML =
    '<div class="head" style="margin-top:4px"><div><h1>' + esc(cfg.title) + '</h1><div class="muted small">' + esc(cfg.desc) + '</div></div><div class="row"><button class="btn sm primary" id="segAdd">+ Tambah</button>' + (canManage() && !cfg.noAi ? '<button class="btn sm" id="segAiBtn"' + (S.hasKey ? "" : ' title="Perlu kunci API"') + ">✨ Cari dengan AI</button>" : "") + "</div></div>" +
    (cfg.subs ? '<div class="subtabs">' + cfg.subs.map(function (s) { return '<button data-go="' + kind + '" data-sub="' + s.id + '" class="' + (s.id === sub ? "active" : "") + '">' + esc(s.label) + "</button>"; }).join("") + "</div>" : "") +
    '<div class="filters"><input type="search" id="segQ" placeholder="Cari nama, daerah, kata kunci..." value="' + esc(ui.q) + '">' +
    R.fkeys.map(function (k) { return '<select data-f="' + k + '"><option value="">' + (fLabel[k] || k) + ": semua</option>" + opts(k) + "</select>"; }).join("") +
    (ui.q || Object.keys(ui.f).some(function (k) { return ui.f[k]; }) ? '<button class="btn sm ghost" id="segClear">Kosongkan</button>' : "") + "</div>" +
    '<div class="small muted" style="margin:0 2px 6px">' + (loaded ? rows.length + " rekod" + (rows.length !== R.base.length ? " daripada " + R.base.length : "") : "Memuat...") + "</div>" +
    (!loaded ? '<div class="progress busy"><i></i></div>' : !rows.length ? '<div class="empty">Tiada rekod.' + (R.base.length ? "" : (kind === "terpilih" ? " Tekan + Tambah atau pilih sekolah dari senarai Sekolah." : canManage() ? ' Data seed belum ada; cuba "Cari dengan AI" atau tambah manual.' : "")) + "</div>" :
      rows.slice(0, ui.limit).map(function (r) { return segRow(kind, r); }).join("") + (rows.length > ui.limit ? '<div style="text-align:center;margin:10px 0"><button class="btn" id="segMore">Tunjuk lagi (' + (rows.length - ui.limit) + " lagi)</button></div>" : ""));
  var main = $("#main");
  $("#segQ").oninput = function (e) { ui.q = e.target.value; ui.limit = 60; renderSeg(); var q = $("#segQ"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); };
  $$("select[data-f]", main).forEach(function (sel) { sel.onchange = function () { ui.f[sel.getAttribute("data-f")] = sel.value; ui.limit = 60; renderSeg(); }; });
  var cl = $("#segClear"); if (cl) cl.onclick = function () { ui.q = ""; ui.f = {}; renderSeg(); };
  var more = $("#segMore"); if (more) more.onclick = function () { ui.limit += 100; renderSeg(); };
  $("#segAdd").onclick = function () { segForm(kind, R.subCfg ? R.subCfg.def : {}); };
  var ai = $("#segAiBtn"); if (ai) ai.onclick = function () { segAiModal(kind); };
  main.onclick = function (e) {
    if (e.target.closest("a") || e.target.closest("[data-pick]")) return;
    var rec = e.target.closest(".rec[data-id]"); if (rec) segDetail(kind, rec.getAttribute("data-id"));
  };
}
function segRow(kind, r) {
  var cfg = SEG[kind];
  var web = r[cfg.webKey || "laman"];
  var meta = cfg.meta(r);
  return '<div class="rec" data-id="' + esc(r.id) + '"><div><div class="ttl">' + esc(cfg.ttl(r)) + '</div><div class="sub">' + esc(cfg.sub(r)) + "</div></div>" +
    '<div class="acts">' + (cfg.statusKey ? '<span class="status ' + esc(String(r[cfg.statusKey] || "Dicadang").split(" ")[0]) + '">' + esc(r[cfg.statusKey] || "Dicadang") + "</span>" : "") + (r.telefon ? '<a class="btn sm" href="' + esc(telHref(r.telefon)) + '">📞</a>' : "") + (web ? '<a class="btn sm" href="' + esc(linkify(web)) + '" target="_blank" rel="noopener">🔗</a>' : "") + "</div>" +
    (meta.length ? '<div class="meta">' + meta.map(function (m) { return '<span class="chip">' + esc(String(m).length > 90 ? String(m).slice(0, 90) + "…" : m) + "</span>"; }).join("") + "</div>" : "") + "</div>";
}
function segDetail(kind, id) {
  var cfg = SEG[kind], r = (SEGD[kind] || []).filter(function (x) { return x.id === id; })[0];
  if (!r) return;
  var kv = cfg.fields.filter(function (f) { return r[f.k]; }).map(function (f) {
    var v = r[f.k];
    if (f.k === "laman" || f.k === "link") v = '<a href="' + esc(linkify(v)) + '" target="_blank" rel="noopener">' + esc(v) + "</a>";
    else if (f.k === "telefon") v = '<a href="' + esc(telHref(v)) + '">' + esc(v) + "</a>";
    else if (f.k === "emel") v = '<a href="mailto:' + esc(v) + '">' + esc(v) + "</a>";
    else v = esc(v).replace(/\n/g, "<br>");
    return "<b>" + esc(f.l.split(" (")[0]) + "</b><div>" + v + "</div>";
  }).join("");
  openModal('<div class="head"><div><h2>' + esc(cfg.ttl(r)) + '</h2><div class="muted small">' + esc(cfg.sub(r)) + '</div></div></div><div class="kv">' + kv + '</div><div class="small muted" style="margin-top:12px">Dikemas kini ' + fmtTime(r.updatedAt) + (r.by ? " oleh " + esc(r.by) : "") + "</div>" +
    '<div class="row" style="margin-top:14px"><button class="btn primary" id="dEdit">Ubah</button>' + (cfg.extraBtn ? cfg.extraBtn(r) : "") + (canManage() ? '<button class="btn bad" id="dDel">Padam</button>' : "") + "</div>", function (el) {
      $("#dEdit", el).onclick = function () { segForm(kind, r); };
      var del = $("#dDel", el); if (del) del.onclick = function () {
        if (!confirm("Padam rekod ini?")) return;
        api("segDelete", { kind: kind, id: id }).then(function () { SEGD[kind] = SEGD[kind].filter(function (x) { return x.id !== id; }); cset("mk_seg_" + kind, SEGD[kind]); closeModal(); toast("Dipadam"); render(); }).catch(function (e) { toast(e.message, true); });
      };
    });
}
function segForm(kind, r) {
  var cfg = SEG[kind]; r = r || {};
  var html = '<div class="head"><h2>' + (r.id ? "Ubah" : "Tambah") + " · " + esc(cfg.title) + '</h2></div><form id="segF"><div class="grid2">' + cfg.fields.map(function (f) {
    var v = r[f.k] || "";
    if (f.t === "select") return '<label class="f"><span>' + esc(f.l) + '</span><select name="' + f.k + '">' + (f.req ? "" : '<option value="">-</option>') + f.o.map(function (o) { return '<option ' + (v === o ? "selected" : "") + ">" + esc(o) + "</option>"; }).join("") + (v && f.o.indexOf(v) < 0 ? "<option selected>" + esc(v) + "</option>" : "") + "</select></label>";
    if (f.t === "textarea") return '<label class="f" style="grid-column:1/-1"><span>' + esc(f.l) + '</span><textarea name="' + f.k + '">' + esc(v) + "</textarea></label>";
    return '<label class="f"><span>' + esc(f.l) + '</span><input type="text" name="' + f.k + '" value="' + esc(v) + '" ' + (f.req ? "required" : "") + "></label>";
  }).join("") + '</div><div class="row" style="margin-top:8px"><button class="btn primary" type="submit" id="segSaveBtn">Simpan</button><button class="btn" type="button" data-close>Batal</button></div></form>';
  openModal(html, function (el) {
    $("#segF", el).onsubmit = function (e) {
      e.preventDefault();
      var row = { id: r.id }; new FormData(e.target).forEach(function (v, k) { row[k] = v; });
      var btn = $("#segSaveBtn", el); btn.disabled = true; btn.innerHTML = '<i class="spin"></i> Simpan...';
      api("segSave", { kind: kind, row: row }).then(function (res) {
        var now = new Date().toISOString(); row.id = res.id; row.updatedAt = now; row.by = S.user.name;
        var list = SEGD[kind] || []; var i = list.map(function (x) { return x.id; }).indexOf(res.id);
        if (i >= 0) list[i] = Object.assign({}, list[i], row); else list.unshift(row);
        SEGD[kind] = list; cset("mk_seg_" + kind, list);
        closeModal(); toast("Disimpan"); if (view !== kind) go(kind); else render();
      }).catch(function (err) { toast(err.message, true); btn.disabled = false; btn.textContent = "Simpan"; });
    };
  });
}
function pickTerpilih(id) {
  var r = (SEGD.sekolah || []).filter(function (x) { return x.id === id; })[0]; if (!r) return;
  closeModal();
  segForm("terpilih", { sekolah: r.nama, kategori: r.kategori, negeri: r.negeri, daerah: r.daerah, alamat: r.alamat, telefon: r.telefon, pic_staf: S.user.name, status: "Dicadang" });
}
function segAiModal(kind) {
  var cfg = SEG[kind];
  var ph = { sekolah: "cth. sekolah antarabangsa di Shah Alam dan Klang", sponsorship: "cth. biasiswa untuk pelajar diploma IPTS 2027", agensi: "cth. yayasan negeri yang beri tajaan pelajar" }[kind];
  openModal('<div class="head"><div><h2>✨ Cari dengan AI · ' + esc(cfg.title) + '</h2><div class="muted small">Claude mencari di web dan mencadangkan rekod. Semak sebelum tambah.</div></div></div>' +
    (!S.hasKey ? '<div class="panel warn small">Kunci API Anthropic belum dipasang. <a href="#" data-go="settings" data-sub="claude">Pasang di Tetapan</a>.</div>' : '<div class="row"><input type="text" id="aiQ" placeholder="' + esc(ph) + '" style="flex:1"><button class="btn primary" id="aiGo">Cari</button></div><div id="aiOut" style="margin-top:12px"></div>'), function (el) {
      var go_ = $("#aiGo", el); if (!go_) return;
      var run = function () {
        var q = $("#aiQ", el).value.trim(); if (!q) return;
        go_.disabled = true; $("#aiOut", el).innerHTML = '<div class="progress busy"><i></i></div><div class="small muted">Mencari... biasanya 20-60 saat.</div>';
        api("segAi", { kind: kind, query: q }).then(function (res) {
          go_.disabled = false;
          var rows = res.rows || [];
          $("#aiOut", el).innerHTML = (res.note ? '<div class="small muted">' + esc(res.note) + "</div>" : "") + (!rows.length ? '<div class="empty">Tiada cadangan.</div>' : '<div class="row between" style="margin:6px 0"><b>' + rows.length + ' cadangan</b><button class="btn sm primary" id="aiAll">Tambah semua</button></div>' + rows.map(function (r, i) { return '<div class="rec" style="cursor:default"><div><div class="ttl">' + esc(cfg.ttl(r)) + '</div><div class="sub">' + esc(cfg.sub(r)) + '</div><div class="small" style="margin-top:4px">' + esc(cfg.meta(r).join(" · ")) + (r.syarat ? "<br>" + esc(r.syarat) : "") + (r.alamat ? "<br>" + esc(r.alamat) : "") + '</div></div><div class="acts"><button class="btn sm" data-ai-add="' + i + '">Tambah</button></div></div>'; }).join(""));
          var add = function (i, btn) { btn.disabled = true; return api("segSave", { kind: kind, row: rows[i] }).then(function (res2) { btn.textContent = "✓"; var row = Object.assign({}, rows[i], { id: res2.id, updatedAt: new Date().toISOString(), by: S.user.name }); SEGD[kind] = [row].concat(SEGD[kind] || []); cset("mk_seg_" + kind, SEGD[kind]); render(); }).catch(function (e) { btn.disabled = false; toast(e.message, true); }); };
          $$("[data-ai-add]", el).forEach(function (b) { b.onclick = function () { add(Number(b.getAttribute("data-ai-add")), b); }; });
          var all = $("#aiAll", el); if (all) all.onclick = function () { all.disabled = true; var btns = $$("[data-ai-add]", el); var p = Promise.resolve(); btns.forEach(function (b, i) { if (!b.disabled) p = p.then(function () { return add(i, b); }); }); p.then(function () { toast("Semua ditambah"); }); };
        }).catch(function (e) { go_.disabled = false; $("#aiOut", el).innerHTML = '<div class="panel warn small">' + esc(e.message) + "</div>"; });
      };
      go_.onclick = run; $("#aiQ", el).onkeydown = function (e) { if (e.key === "Enter") run(); };
      $("#aiQ", el).focus();
    });
}

// ===== AI Marketing flow =====
function lastRun(agent) { return (S.runs || []).filter(function (r) { return r.agent === agent; })[0]; }
function isBusy(agent) { return !!BUSY[agent] || !!(S.running && S.running[agent]); }
function runStatus(agent, short) {
  var r = lastRun(agent);
  if (isBusy(agent)) return '<span class="chip warn"><i class="spin" style="width:10px;height:10px"></i> Menjana <span class="busy-timer" data-agent="' + agent + '">' + elapsed(agent) + "</span></span>";
  if (!r) return "<span>Belum dijalankan</span>";
  if (r.status === "error") return '<span class="err">Ralat: ' + esc(short ? r.error.slice(0, 60) : r.error) + "</span>";
  return "<b>✓</b> " + fmtTime(r.finishedAt) + (short ? "" : " · " + esc(r.summary));
}
function elapsed(agent) { return BUSY[agent] ? Math.round((Date.now() - BUSY[agent]) / 1000) + "s" : ""; }
setInterval(function () { $$(".busy-timer").forEach(function (el) { el.textContent = elapsed(el.getAttribute("data-agent")); }); }, 1000);
function runBtn(agent, label, cls) {
  if (agent !== "content" && !canManage()) return "";
  var busy = isBusy(agent);
  return '<button class="btn sm ' + (cls || "primary") + '" data-run="' + agent + '" ' + (busy || !S.hasKey ? "disabled" : "") + (!S.hasKey ? ' title="Kunci API belum dipasang"' : "") + ">" + (busy ? '<i class="spin"></i> Menjana' : esc(label || "Jalankan")) + "</button>";
}
function runAgent(agent, then) {
  if (!S.hasKey) return toast("Kunci API Anthropic belum dipasang (Tetapan).", true);
  if (!S.profile.brand) return toast("Isi profil perniagaan dahulu (Tetapan).", true);
  if (isBusy(agent)) return toast("Ejen sedang berjalan");
  BUSY[agent] = Date.now(); render();
  toast(AGENTS[agent].name + " sedang menjana... biasanya 20-90 saat");
  api("run", { agent: agent }).then(function (r) {
    delete BUSY[agent];
    if (r.already) { toast("Ejen sedang berjalan di tempat lain"); return load(true); }
    if (r.status === "error") { toast("Ralat " + AGENTS[agent].name + ": " + r.error, true); return load(true); }
    toast(AGENTS[agent].name + " siap · " + r.summary);
    return load(true).then(function () { if (then) runAgent(then); });
  }).catch(function (e) { delete BUSY[agent]; toast(e.message, true); load(true); });
}
function metaLine(item) { return item ? '<div class="small muted">Dijana ' + fmtTime(item.createdAt) + " · " + esc(item.model || "") + (item.usage ? " · " + (item.usage.input + item.usage.output) + " token" : "") + "</div>" : ""; }
function copyBtn(text, label) { return '<button class="btn sm" data-copy="' + esc(text) + '">' + (label || "Salin") + "</button>"; }
function renderFlow() {
  var pending = pendingCount();
  var todayPack = S.content && S.content.data.date === S.today ? S.content : null;
  var shots = todayPack ? todayPack.data.shot_list.length : 0;
  var filmed = todayPack ? Object.keys(todayPack.filmed || {}).filter(function (k) { return todayPack.filmed[k]; }).length : 0;
  var sc = S.schedule;
  var warn = !S.hasKey ? '<div class="panel warn small">Kunci API Anthropic belum dipasang, jadi ejen AI belum boleh dijalankan. ' + (canManage() ? '<a href="#" data-go="settings" data-sub="claude"><b>Pasang di Tetapan</b></a>.' : "Minta Owner/PIC pasang di Tetapan.") + "</div>" :
    !S.profile.brand ? '<div class="panel warn small">Isi <a href="#" data-go="settings"><b>profil perniagaan</b></a> dahulu supaya ejen tahu jenama, produk dan audiens.</div>' : "";
  var card = function (a, num, icon, title, pill, desc, status, actions, cad, cls) {
    return '<div class="step ' + (cls || "") + '" data-a="' + a + '"><span class="num">' + num + '</span><div class="av">' + icon + "</div><h3>" + title + "</h3>" + pill + "<p>" + desc + '</p><div class="st">' + status + '</div><div class="acts">' + actions + '</div><div class="cad">' + cad + "</div></div>";
  };
  $("#main").innerHTML = warn +
    '<div class="muted small" style="margin:4px 2px 12px">' + esc(S.profile.brand || "Perniagaan anda") + " · " + S.today + " · " + (sc.autoRun ? "Penjadual automatik hidup" : "Penjadual automatik mati") + " · model " + esc(S.models[S.model] || S.model) + "</div>" +
    '<div class="board">' +
    card(1, "01", "🤖", "Research", '<span class="pill">AI</span>', "Cari trend &amp; apa yang orang cari.", runStatus("research"), runBtn("research", "Jalankan") + '<button class="btn sm" data-go="research">Lihat</button>', "Isnin pagi · " + esc(sc.research)) +
    card(2, "02", "🧑‍💼", "Marketing manager", '<span class="pill">AI</span>', "Rancang minggu &amp; tulis brief.", runStatus("manager"), runBtn("manager", "Rancang minggu") + '<button class="btn sm" data-go="plan">Lihat</button>', "Isnin · " + esc(sc.manager)) +
    card(3, "03", "🎨", "Content", '<span class="pill">AI</span>', "Kapsyen, shot list, poster.", runStatus("content"), runBtn("content", "Jana hari ini") + '<button class="btn sm" data-go="content">Lihat</button>', "Setiap hari · " + esc(sc.content)) +
    card(4, "04", "👤", "Content creator", '<span class="pill human">Human</span>', "Buka app, rakam ikut shot list.", todayPack ? filmed + "/" + shots + " shot dirakam hari ini" : "Tiada shot list hari ini lagi", '<button class="btn sm primary" data-go="creator">Buka shot list</button>', "Setiap hari", "human") +
    card(5, "05", "📣", "Ads", '<span class="pill">AI</span>', "Potongan iklan, semak keputusan.", runStatus("ads"), runBtn("ads", "Semak iklan") + '<button class="btn sm" data-go="ads">Lihat</button>', "Setiap 2 hari · " + esc(sc.ads)) +
    card(6, "06", "👤", "Owner", '<span class="pill you">You</span>', "Luluskan perkara besar, dari telefon.", pending ? '<b style="color:#9ae6b4">' + pending + "</b> menunggu kelulusan" : "Tiada yang menunggu", '<button class="btn sm" style="background:#fff;color:#1b1b1a" data-go="owner">Buka kelulusan</button>', "Bila perlu", "owner") +
    "</div>" +
    '<div class="panel"><div class="head"><h2>Jalankan semua</h2><div class="row">' + (canManage() ? '<button class="btn sm accent" data-run="research" data-then="manager" ' + (S.hasKey ? "" : "disabled") + ">Research → Manager</button>" : "") + '<button class="btn sm" data-run="content" ' + (S.hasKey ? "" : "disabled") + ">Kandungan hari ini</button>" + (canManage() ? '<button class="btn sm" data-run="ads" ' + (S.hasKey ? "" : "disabled") + ">Semak iklan</button>" : "") + "</div></div>" +
    '<div class="caps" style="margin:10px 0 6px">Log larian</div><ul class="list runs">' + (S.runs.slice(0, 8).map(function (r) {
      return '<li><span class="t">' + fmtTime(r.startedAt) + "</span><span>" + esc(r.step) + " " + esc(r.name) + '</span><span class="chip ' + (r.status === "ok" ? "ok" : r.status === "error" ? "bad" : "warn") + '">' + (r.status === "running" ? "berjalan" : r.status === "ok" ? "siap" : "ralat") + '</span><span class="muted">' + esc(r.summary || r.error || "") + (r.tokens ? " · " + r.tokens + " token" : "") + (r.by ? " · " + esc(r.by) : "") + "</span></li>";
    }).join("") || '<li class="muted">Belum ada larian.</li>') + "</ul></div>";
}
function renderResearch() {
  var r = S.research;
  $("#main").innerHTML = backBtn("flow") + '<div class="panel"><div class="head"><div><h2>01 · Research <span class="pill">AI</span></h2><div class="muted small">Isnin pagi · cari trend &amp; apa yang orang cari (web search)</div></div>' + runBtn("research", "Jalankan research") + '</div><div class="st small">' + runStatus("research") + "</div></div>" +
    (!r ? '<div class="empty">Belum ada research.</div>' :
    '<div class="panel">' + metaLine(r) + "<p>" + esc(r.data.summary) + "</p>" +
    '<div class="caps">Trend minggu ini</div><ul class="list">' + r.data.trends.map(function (t) { return "<li><b>" + esc(t.title) + '</b><div class="small">' + esc(t.why_it_matters) + '</div><div class="small muted">Sumber: ' + esc(t.source) + "</div></li>"; }).join("") + "</ul>" +
    '<div class="caps" style="margin-top:12px">Apa orang cari</div><div>' + r.data.search_queries.map(function (q) { return '<span class="chip">' + esc(q.query) + ' <span class="muted">· ' + esc(q.intent) + "</span></span>"; }).join("") + "</div>" +
    '<div class="caps" style="margin-top:12px">Pergerakan pesaing</div><ul class="list">' + r.data.competitor_moves.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
    '<div class="caps" style="margin-top:12px">Peluang</div><ul class="list">' + r.data.opportunities.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
    '<div class="caps" style="margin-top:12px">Hook dicadangkan</div><ul class="list">' + r.data.hooks.map(function (c) { return '<li>"' + esc(c) + '" ' + copyBtn(c) + "</li>"; }).join("") + "</ul>" +
    '<div class="caps" style="margin-top:12px">Elakkan</div><ul class="list">' + (r.data.avoid || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
    (r.notes ? '<details><summary>Nota carian web penuh</summary><pre class="raw">' + esc(r.notes) + "</pre></details>" : "") + "</div>");
}
function renderPlan() {
  var p = S.plan;
  $("#main").innerHTML = backBtn("flow") + '<div class="panel"><div class="head"><div><h2>02 · Marketing manager <span class="pill">AI</span></h2><div class="muted small">Isnin · rancang minggu &amp; tulis brief untuk Content dan Ads</div></div>' + runBtn("manager", "Rancang minggu ini") + '</div><div class="st small">' + runStatus("manager") + "</div>" + (!S.research ? '<div class="small muted">Tip: jalankan Research dahulu supaya pelan berasaskan trend semasa.</div>' : "") + "</div>" +
    (!p ? '<div class="empty">Belum ada pelan mingguan.</div>' :
    '<div class="panel">' + metaLine(p) + '<h2 style="margin-top:6px">' + esc(p.data.theme) + "</h2><p>" + esc(p.data.goal) + "</p>" +
    '<div class="row">' + p.data.kpis.map(function (k) { return '<span class="chip ok">' + esc(k.name) + ": " + esc(k.target) + "</span>"; }).join("") + "</div>" +
    '<div class="row" style="margin-top:6px">' + p.data.pillars.map(function (k) { return '<span class="chip">' + esc(k) + "</span>"; }).join("") + "</div>" +
    '<div class="caps" style="margin-top:12px">Jadual minggu (mula ' + esc(p.data.week_start) + ')</div><table class="sched">' + p.data.schedule.map(function (s) { return "<tr><td>" + esc(s.day) + "</td><td><div><b>" + esc(s.platform) + "</b> · " + esc(s.format) + "</div><div>" + esc(s.idea) + '</div><div class="small muted">CTA: ' + esc(s.cta) + "</div></td></tr>"; }).join("") + "</table>" +
    '<div class="caps" style="margin-top:12px">Bajet iklan</div><div><b>' + rm(p.data.budget.ads_rm) + '</b> <span class="muted">· ' + esc(p.data.budget.note) + "</span></div>" +
    '<div class="caps" style="margin-top:12px">Keputusan besar (untuk Owner)</div><ul class="list">' + (p.data.big_decisions.map(function (d) { return "<li><b>" + esc(d.title) + '</b> <span class="chip ' + (d.needs_owner ? "warn" : "") + '">' + rm(d.amount_rm) + (d.needs_owner ? " · perlu Owner" : "") + '</span><div class="small">' + esc(d.detail) + "</div></li>"; }).join("") || '<li class="muted">Tiada.</li>') + "</ul>" +
    '<div class="caps" style="margin-top:12px">Brief untuk Content</div><div class="caption">' + esc(p.data.brief_for_content) + "</div>" +
    '<div class="caps" style="margin-top:12px">Brief untuk Ads</div><div class="caption">' + esc(p.data.brief_for_ads) + "</div>" +
    (p.data.manager_note ? '<div class="small muted">' + esc(p.data.manager_note) + "</div>" : "") + "</div>");
}
function renderContent() {
  var c = S.content;
  $("#main").innerHTML = backBtn("flow") + '<div class="panel"><div class="head"><div><h2>03 · Content <span class="pill">AI</span></h2><div class="muted small">Setiap hari · kapsyen, shot list, poster</div></div>' + runBtn("content", "Jana untuk hari ini") + '</div><div class="st small">' + runStatus("content") + "</div>" + (!S.plan ? '<div class="small muted">Tip: jalankan Marketing manager dahulu supaya kandungan ikut pelan minggu.</div>' : "") + "</div>" +
    (!c ? '<div class="empty">Belum ada pakej kandungan.</div>' :
    '<div class="panel">' + metaLine(c) + '<h2 style="margin-top:6px">' + esc(c.data.date) + " · " + esc(c.data.focus) + "</h2>" +
    '<div class="caps" style="margin-top:12px">Pos hari ini</div><div class="card-grid">' + c.data.posts.map(function (p) { return '<div class="mini"><h5>' + esc(p.platform) + " · " + esc(p.format) + ' <span class="muted small">· ' + esc(p.best_time) + "</span></h5><div><b>Hook:</b> " + esc(p.hook) + '</div><div class="caption">' + esc(p.caption) + '</div><div class="tags">' + p.hashtags.map(esc).join(" ") + '</div><div class="small muted">CTA: ' + esc(p.cta) + '</div><div class="row" style="margin-top:6px">' + copyBtn(p.caption + "\n\n" + p.hashtags.join(" "), "Salin kapsyen") + "</div></div>"; }).join("") + "</div>" +
    '<div class="caps" style="margin-top:12px">Shot list (' + c.data.shot_list.length + ')</div><table class="sched">' + c.data.shot_list.map(function (s) { return "<tr><td>" + esc(s.id) + "</td><td><div><b>" + esc(s.scene) + '</b></div><div class="small">' + esc(s.shot_type) + " · " + s.duration_s + "s · props: " + esc(s.props) + " · " + esc(s.talent) + '</div><div class="small muted">' + esc(s.notes) + "</div></td></tr>"; }).join("") + "</table>" +
    '<div class="row" style="margin-top:8px"><button class="btn sm primary" data-go="creator">Buka mod Pencipta untuk tandakan rakaman</button></div>' +
    '<div class="caps" style="margin-top:12px">Brief poster</div><div class="card-grid">' + (c.data.poster_briefs.map(function (p) { return '<div class="mini"><h5>' + esc(p.title) + '</h5><div style="font-size:18px;font-weight:600">' + esc(p.headline) + "</div><div>" + esc(p.subheadline) + '</div><div class="small" style="margin-top:4px">' + esc(p.visual_direction) + '</div><div class="small muted">Saiz: ' + esc(p.size) + "</div></div>"; }).join("") || '<div class="muted">Tiada poster hari ini.</div>') + "</div>" +
    '<div class="caps" style="margin-top:12px">Tip untuk pencipta</div><ul class="list">' + (c.data.creator_tips || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>");
}
function renderCreator() {
  var dates = S.contentDates || [];
  if (!creatorDate) creatorDate = dates.indexOf(S.today) >= 0 ? S.today : dates[0] || S.today;
  var el = $("#main");
  var draw = function (pack) {
    var filmed = (pack && pack.filmed) || {};
    var shots = (pack && pack.data.shot_list) || [];
    var done = shots.filter(function (s) { return filmed[s.id]; }).length;
    var all = [S.today].concat(dates).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort().reverse();
    el.innerHTML = '<div class="panel"><div class="head"><div><h2>04 · Content creator <span class="pill human">Human</span></h2><div class="muted small">Rakam ikut shot list, tandakan siap</div></div><div class="row"><select id="crDate" style="width:auto">' + all.map(function (d) { return '<option value="' + d + '" ' + (d === creatorDate ? "selected" : "") + ">" + d + (d === S.today ? " (hari ini)" : "") + "</option>"; }).join("") + "</select></div></div>" +
      (!pack ? '<div class="empty">Tiada shot list untuk ' + creatorDate + ".<br><br>" + runBtn("content", "Minta ejen Content jana sekarang") + "</div>" :
      "<div><b>" + esc(pack.data.focus) + '</b></div><div class="progress"><i style="width:' + (shots.length ? (done / shots.length) * 100 : 0) + '%"></i></div><div class="small muted">' + done + "/" + shots.length + " shot dirakam</div>" +
      '<div id="shots">' + shots.map(function (s) { return '<div class="shot ' + (filmed[s.id] ? "done" : "") + '" data-id="' + esc(s.id) + '"><div class="box">✓</div><div><div class="sid">' + esc(s.id) + " · " + s.duration_s + "s · " + esc(s.shot_type) + '</div><div class="scene">' + esc(s.scene) + '</div><div class="meta">Props: ' + esc(s.props) + " · Talent: " + esc(s.talent) + '</div><div class="meta">' + esc(s.notes) + "</div></div></div>"; }).join("") + "</div>" +
      '<div class="caps" style="margin-top:12px">Kapsyen untuk ditampal</div>' + pack.data.posts.map(function (p) { return '<div class="mini" style="margin:6px 0"><h5>' + esc(p.platform) + " · " + esc(p.format) + " · " + esc(p.best_time) + '</h5><div class="caption">' + esc(p.caption) + '</div><div class="tags">' + p.hashtags.map(esc).join(" ") + "</div>" + copyBtn(p.caption + "\n\n" + p.hashtags.join(" ")) + "</div>"; }).join("") +
      '<label class="f"><span>Nota pencipta (apa yang berjaya dirakam, masalah, idea)</span><textarea id="crNotes">' + esc(pack.creatorNotes || "") + '</textarea></label><button class="btn primary" id="crSave">Simpan nota</button>') +
      "</div>" +
      '<div class="panel"><h2>Masukkan keputusan pos</h2><div class="muted small">Ejen Ads akan semak nombor ini setiap 2 hari.</div><form id="metricForm" class="grid2">' +
      '<label class="f"><span>Tarikh</span><input type="date" name="date" value="' + S.today + '"></label>' +
      '<label class="f"><span>Platform</span><select name="platform">' + (S.profile.platforms || ["TikTok"]).map(function (p) { return "<option>" + esc(p) + "</option>"; }).join("") + "<option>Iklan berbayar</option></select></label>" +
      '<label class="f"><span>Label pos / iklan</span><input type="text" name="label" placeholder="cth. Video hook jujur"></label>' +
      '<label class="f"><span>Tontonan</span><input type="number" name="views" inputmode="numeric"></label><label class="f"><span>Suka</span><input type="number" name="likes" inputmode="numeric"></label><label class="f"><span>Komen</span><input type="number" name="comments" inputmode="numeric"></label><label class="f"><span>Kongsi</span><input type="number" name="shares" inputmode="numeric"></label>' +
      '<label class="f"><span>Belanja iklan (RM)</span><input type="number" name="spend_rm" step="0.01" inputmode="decimal"></label><label class="f"><span>Pertanyaan / lead</span><input type="number" name="leads" inputmode="numeric"></label>' +
      '<div><button class="btn primary" type="submit">Simpan keputusan</button></div></form>' +
      '<div class="caps" style="margin-top:12px">Rekod terkini</div><ul class="list small">' + (S.metrics.slice(0, 8).map(function (m) { return "<li>" + esc(m.date) + " · " + esc(m.platform) + " " + esc(m.label) + " · " + m.views + " tontonan · " + m.likes + " suka · RM" + m.spend_rm + " · " + m.leads + " lead" + (m.by ? " · " + esc(m.by) : "") + ' <button class="btn sm" data-delmetric="' + m.id + '">Padam</button></li>'; }).join("") || '<li class="muted">Belum ada.</li>') + "</ul></div>";
    $("#crDate").onchange = function (e) { creatorDate = e.target.value; renderCreator(); };
    var shotsEl = $("#shots");
    if (shotsEl) shotsEl.addEventListener("click", function (e) {
      var row = e.target.closest(".shot"); if (!row) return;
      var id = row.getAttribute("data-id"), val = !row.classList.contains("done");
      row.classList.toggle("done", val);
      var f = {}; f[id] = val;
      api("shots", { date: creatorDate, filmed: f }).then(function () { if (pack) { pack.filmed = pack.filmed || {}; pack.filmed[id] = val; } }).catch(function (err) { toast(err.message, true); });
    });
    var saveBtn = $("#crSave");
    if (saveBtn) saveBtn.onclick = function () { api("shots", { date: creatorDate, creatorNotes: $("#crNotes").value }).then(function () { toast("Nota disimpan"); }).catch(function (err) { toast(err.message, true); }); };
    $("#metricForm").onsubmit = function (e) {
      e.preventDefault();
      var body = {}; new FormData(e.target).forEach(function (v, k) { body[k] = v; });
      api("metricAdd", body).then(function () { toast("Keputusan disimpan"); load(true); }).catch(function (err) { toast(err.message, true); });
    };
  };
  var pack = S.content && S.content.data.date === creatorDate ? S.content : null;
  if (pack || dates.indexOf(creatorDate) < 0) draw(pack);
  else api("content", { date: creatorDate }).then(draw).catch(function () { draw(null); });
}
function delMetric(id) { api("metricDelete", { id: id }).then(function () { load(true); }).catch(function (e) { toast(e.message, true); }); }
function renderAds() {
  var a = S.ads;
  var verdictCls = function (v) { return /terus|teruskan|good|scale|continue|sasaran/i.test(v) ? "ok" : /tiada|no data/i.test(v) ? "" : "warn"; };
  $("#main").innerHTML = backBtn("flow") + '<div class="panel"><div class="head"><div><h2>05 · Ads <span class="pill">AI</span></h2><div class="muted small">Setiap 2 hari · potongan iklan dari rakaman siap, semak keputusan</div></div>' + runBtn("ads", "Semak & cadang iklan") + '</div><div class="st small">' + runStatus("ads") + "</div></div>" +
    (!a ? '<div class="empty">Belum ada cadangan iklan.</div>' :
    '<div class="panel">' + metaLine(a) + '<div class="caps" style="margin-top:8px">Semakan keputusan</div><div><span class="chip ' + verdictCls(a.data.results_check.verdict) + '">' + esc(a.data.results_check.verdict) + "</span></div><p>" + esc(a.data.results_check.summary) + '</p><ul class="list">' + a.data.results_check.actions.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
    '<div class="caps" style="margin-top:12px">Cadangan bajet 2 hari</div><div><b>' + rm(a.data.budget_recommendation.daily_rm) + "/hari</b> · jumlah " + rm(a.data.budget_recommendation.total_rm) + ' <div class="small muted">' + esc(a.data.budget_recommendation.reason) + "</div></div>" +
    '<div class="caps" style="margin-top:12px">Potongan iklan (' + a.data.ad_cuts.length + ')</div><div class="card-grid">' + a.data.ad_cuts.map(function (c) { return '<div class="mini"><h5>' + esc(c.name) + " · " + c.length_s + "s · " + esc(c.platform) + "</h5><div><b>Hook:</b> " + esc(c.hook) + '</div><div class="caption">' + esc(c.script) + '</div><div class="small">Shot: ' + c.source_shot_ids.map(function (s) { return '<span class="chip">' + esc(s) + "</span>"; }).join("") + '</div><div class="small muted">Audiens: ' + esc(c.audience) + " · CTA: " + esc(c.cta) + "</div></div>"; }).join("") + "</div>" +
    '<div class="caps" style="margin-top:12px">Keputusan besar (untuk Owner)</div><ul class="list">' + (a.data.big_decisions.map(function (d) { return "<li><b>" + esc(d.title) + '</b> <span class="chip warn">' + rm(d.amount_rm) + '</span><div class="small">' + esc(d.detail) + "</div></li>"; }).join("") || '<li class="muted">Tiada.</li>') + "</ul></div>");
}
function renderOwner() {
  var pend = S.approvals.filter(function (a) { return a.status === "pending"; });
  var hist = S.approvals.filter(function (a) { return a.status !== "pending"; }).slice(0, 20);
  var ok = canApprove();
  $("#main").innerHTML = '<div class="panel dark"><h2>06 · Owner <span class="pill you">You</span></h2><div class="muted small">Luluskan perkara besar, dari telefon. Ambang: ' + rm(S.settings.bigBudgetRM) + " ke atas atau keputusan strategik." + (ok ? "" : " Anda hanya boleh melihat; kelulusan oleh Owner.") + "</div></div>" +
    '<div class="caps" style="margin:14px 4px 4px">Menunggu kelulusan (' + pend.length + ")</div>" +
    (pend.map(function (a) { return '<div class="approval"><div class="head"><div><div class="small muted">' + esc(a.agent) + " · " + fmtTime(a.createdAt) + '</div><div style="font-size:17px;font-weight:600">' + esc(a.title) + '</div></div><div class="amt">' + rm(a.amount_rm) + "</div></div><div>" + esc(a.detail) + "</div>" + (ok ? '<input type="text" id="note-' + a.id + '" placeholder="Nota (pilihan): syarat, had bajet..." style="margin-top:8px"><div class="btns"><button class="btn ok" data-decide="approved" data-id="' + a.id + '">✓ Lulus</button><button class="btn bad" data-decide="rejected" data-id="' + a.id + '">✕ Tolak</button></div>' : "") + "</div>"; }).join("") || '<div class="empty">Tiada apa-apa menunggu. Ejen akan hantar ke sini bila ada keputusan besar.</div>') +
    '<div class="caps" style="margin:18px 4px 4px">Sejarah</div>' +
    (hist.map(function (a) { return '<div class="approval done"><div class="head"><div><div class="small muted">' + esc(a.agent) + " · " + fmtTime(a.decidedAt) + (a.decidedBy ? " · " + esc(a.decidedBy) : "") + "</div><b>" + esc(a.title) + '</b> <span class="chip ' + (a.status === "approved" ? "ok" : "bad") + '">' + (a.status === "approved" ? "Diluluskan" : "Ditolak") + "</span></div><div>" + rm(a.amount_rm) + "</div></div>" + (a.note ? '<div class="small">Nota: ' + esc(a.note) + "</div>" : "") + (ok ? '<button class="btn sm" style="margin-top:6px" data-decide="pending" data-id="' + a.id + '">Buka semula</button>' : "") + "</div>"; }).join("") || '<div class="muted small" style="padding:0 4px">Belum ada keputusan.</div>');
}
function decide(id, status) {
  var noteEl = $("#note-" + id);
  api("approval", { id: id, status: status, note: noteEl ? noteEl.value : "" }).then(function () { toast(status === "approved" ? "Diluluskan" : status === "rejected" ? "Ditolak" : "Dibuka semula"); load(true); }).catch(function (e) { toast(e.message, true); });
}

// ===== Tetapan (profil, Claude API, jadual, staf, pemasangan) =====
function renderSettings() {
  var p = S.profile, st = S.settings, sc = st.schedule;
  var f = function (label, name, val, ph, type) { return '<label class="f"><span>' + label + '</span><input type="' + (type || "text") + '" name="' + name + '" value="' + esc(val) + '" placeholder="' + esc(ph || "") + '"></label>'; };
  var list = S.staff || [];
  $("#main").innerHTML =
    '<div class="subtabs"><button data-st="profile" class="active">Profil</button><button data-st="claude">Claude API &amp; jadual</button><button data-st="staff">Staf</button><button data-st="install">Pemasangan</button></div>' +
    '<form id="profileForm" class="panel st-sec" data-sec="profile"><h2>Profil perniagaan</h2><div class="muted small">Semua ejen AI membaca profil ini.</div><div class="grid2">' +
    f("Nama jenama / unit", "brand", p.brand, "cth. UoC Corporate Marketing") + f("Jenis perniagaan / organisasi", "business", p.business, "cth. Universiti swasta - pengambilan pelajar") + f("Produk / servis utama", "products", p.products, "cth. program diploma & ijazah, open day") + f("Audiens sasaran", "audience", p.audience, "cth. lepasan SPM/STPM 17-22 & ibu bapa") + f("Lokasi", "location", p.location) + f("Platform (pisah dengan koma)", "platforms", (p.platforms || []).join(", ")) + f("Nada suara", "tone", p.tone) +
    '<label class="f"><span>Bahasa output ejen</span><select name="language"><option value="ms" ' + (p.language === "ms" ? "selected" : "") + '>Bahasa Malaysia</option><option value="mix" ' + (p.language === "mix" ? "selected" : "") + '>Campur BM + English</option><option value="en" ' + (p.language === "en" ? "selected" : "") + ">English</option></select></label>" +
    f("Kelebihan unik (USP)", "usp", p.usp) + f("Bajet iklan bulanan (RM)", "monthlyAdsBudgetRM", p.monthlyAdsBudgetRM, "", "number") + "</div>" +
    '<label class="f"><span>Nota untuk ejen (promosi akan datang, perkara yang tak boleh disebut, dll.)</span><textarea name="notes">' + esc(p.notes) + '</textarea></label><button class="btn primary" type="submit">Simpan profil</button></form>' +
    '<form id="settingsForm" class="panel st-sec" data-sec="claude" hidden><h2>Claude API &amp; kelulusan</h2><div class="small muted">Status: ' + (st.hasKey ? '<span class="chip ok">kunci dipasang ' + esc(st.apiKey) + "</span>" : '<span class="chip warn">tiada kunci - ejen AI tidak boleh berjalan</span>') + "</div>" +
    '<label class="f"><span>Kunci API Anthropic (disimpan dalam Script Properties projek Apps Script, bukan dalam laman web)</span><input type="password" name="apiKey" placeholder="' + (st.hasKey ? "Biar kosong untuk kekalkan" : "sk-ant-...") + '" autocomplete="off"></label>' +
    '<div class="grid2"><label class="f"><span>Model</span><select name="model">' + Object.keys(S.models).map(function (m) { return '<option value="' + m + '" ' + (st.model === m ? "selected" : "") + ">" + esc(S.models[m]) + "</option>"; }).join("") + "</select></label>" + f("Ambang kelulusan Owner (RM)", "bigBudgetRM", st.bigBudgetRM, "", "number") + "</div>" +
    '<div class="caps" style="margin-top:10px">Jadual automatik</div><label class="switch"><input type="checkbox" name="autoRun" ' + (st.autoRun ? "checked" : "") + '> Penjadual automatik hidup (semak setiap 30 minit)</label><div class="grid2">' +
    '<label class="f"><span>Hari Research + Manager</span><select name="researchDay">' + DAYS.map(function (d, i) { return '<option value="' + i + '" ' + (sc.researchDay == i ? "selected" : "") + ">" + d + "</option>"; }).join("") + "</select></label>" +
    f("Masa Research", "researchTime", sc.researchTime, "", "time") + f("Masa Manager", "planTime", sc.planTime, "", "time") + f("Masa Content (setiap hari)", "contentTime", sc.contentTime, "", "time") + f("Ads setiap berapa hari", "adsEveryDays", sc.adsEveryDays, "", "number") + f("Masa Ads", "adsTime", sc.adsTime, "", "time") + "</div>" +
    '<div class="row"><button class="btn primary" type="submit">Simpan tetapan</button>' + (st.hasKey ? '<button class="btn" type="button" id="clearKey">Buang kunci</button>' : "") + "</div>" +
    '<div class="small muted" style="margin-top:10px">Cara dapatkan kunci: console.anthropic.com → Continue with Google → Billing (tambah kredit) → API Keys → Create Key. Tampal di atas dan Simpan.</div></form>' +
    '<div class="st-sec" data-sec="staff" hidden><div class="panel"><h2>Staf &amp; peranan</h2><div class="muted small">Owner / PIC = lulus keputusan besar, tetapan &amp; staf; Pengurus = jalankan ejen &amp; ubah tetapan; Pencipta = shot list, keputusan pos &amp; segmen. PIN lalai: nombor dalam Staff ID (UOC436 → 436).</div>' +
    '<form id="staffAdd" class="row" style="margin-top:10px"><input type="text" name="staffId" placeholder="Staff ID" style="width:120px"><input type="text" name="name" placeholder="Nama" style="flex:1;min-width:160px"><input type="text" name="email" placeholder="Emel" style="flex:1;min-width:160px"><button class="btn sm primary" type="submit">Tambah</button></form></div>' +
    '<div class="panel" id="staffList">' + list.map(function (s) {
      return '<div class="staff-row"><div><b>' + esc(s.name) + '</b> <span class="role ' + s.role + '">' + roleLabel(s.role) + '</span><div class="sub">' + esc(s.staffId) + " · " + esc(s.email || "tiada emel") + (s.active ? "" : " · <b>tidak aktif</b>") + '</div></div><div class="row">' +
        '<select data-sid="' + esc(s.staffId) + '" data-field="role" style="width:auto;min-height:34px;padding:4px 8px">' + ["creator", "manager", "owner", "admin"].map(function (r) { return '<option value="' + r + '" ' + (s.role === r ? "selected" : "") + ">" + roleLabel(r) + "</option>"; }).join("") + "</select>" +
        '<button class="btn sm" data-sid="' + esc(s.staffId) + '" data-field="active" data-val="' + (s.active ? "0" : "1") + '">' + (s.active ? "Nyahaktif" : "Aktifkan") + "</button>" +
        '<button class="btn sm" data-sid="' + esc(s.staffId) + '" data-field="pin">PIN</button></div></div>';
    }).join("") + "</div></div>" +
    '<div class="panel st-sec" data-sec="install" hidden><h2>Pemasangan</h2><div class="small">Laman web (kongsi kepada staf, buka di telefon, "Add to Home Screen"):<br><b>' + esc(S.siteUrl || location.href) + '</b></div><div class="small muted" style="margin:6px 0">Data disimpan dalam Google Sheet projek Apps Script. Butang di bawah menyemak sheet, mengimport roster staf (jika kosong) dan memasang trigger penjadual.</div>' +
    '<div class="row"><button class="btn" id="setupBtn">Pasang / semak penjadual</button><span id="setupOut" class="small muted"></span></div></div>';
  $$("[data-st]").forEach(function (b) { b.onclick = function () { $$("[data-st]").forEach(function (x) { x.classList.toggle("active", x === b); }); $$(".st-sec").forEach(function (s) { s.hidden = s.getAttribute("data-sec") !== b.getAttribute("data-st"); }); }; });
  if (sub) { var b = $('[data-st="' + sub + '"]'); if (b) b.click(); }
  $("#profileForm").onsubmit = function (e) {
    e.preventDefault(); var body = {}; new FormData(e.target).forEach(function (v, k) { body[k] = v; });
    api("profile", body).then(function () { toast("Profil disimpan"); load(true); }).catch(function (err) { toast(err.message, true); });
  };
  $("#settingsForm").onsubmit = function (e) {
    e.preventDefault(); var fd = {}; new FormData(e.target).forEach(function (v, k) { fd[k] = v; });
    var body = { apiKey: fd.apiKey, model: fd.model, bigBudgetRM: fd.bigBudgetRM, autoRun: !!fd.autoRun, schedule: { researchDay: Number(fd.researchDay), researchTime: fd.researchTime, planTime: fd.planTime, contentTime: fd.contentTime, adsEveryDays: Number(fd.adsEveryDays) || 2, adsTime: fd.adsTime } };
    api("settings", body).then(function (r) { toast(r.hasKey ? "Disimpan - Claude aktif" : "Disimpan (kunci API masih tiada)"); sub = "claude"; load(true); }).catch(function (err) { toast(err.message, true); });
  };
  var ck = $("#clearKey"); if (ck) ck.onclick = function () { if (confirm("Buang kunci API?")) api("settings", { clearKey: true }).then(function () { toast("Kunci dibuang"); sub = "claude"; load(true); }); };
  $("#staffList").onclick = function (e) {
    var b = e.target.closest("button[data-sid]"); if (!b) return;
    var sid = b.getAttribute("data-sid"), fl = b.getAttribute("data-field");
    if (fl === "active") api("staffSave", { staffId: sid, active: b.getAttribute("data-val") === "1" }).then(function () { sub = "staff"; load(true); }).catch(function (err) { toast(err.message, true); });
    if (fl === "pin") { var np = prompt("PIN baru untuk " + sid + ":"); if (np !== null && np.trim()) api("staffSave", { staffId: sid, pin: np.trim() }).then(function () { toast("PIN dikemas kini"); }).catch(function (err) { toast(err.message, true); }); }
  };
  $("#staffList").onchange = function (e) {
    var s = e.target.closest("select[data-sid]"); if (!s) return;
    api("staffSave", { staffId: s.getAttribute("data-sid"), role: s.value }).then(function () { toast("Peranan dikemas kini"); sub = "staff"; load(true); }).catch(function (err) { toast(err.message, true); });
  };
  $("#staffAdd").onsubmit = function (e) {
    e.preventDefault(); var body = {}; new FormData(e.target).forEach(function (v, k) { body[k] = v; });
    api("staffAdd", body).then(function () { toast("Staf ditambah"); sub = "staff"; load(true); }).catch(function (err) { toast(err.message, true); });
  };
  $("#setupBtn").onclick = function () {
    $("#setupOut").textContent = "Sedang semak...";
    api("setup").then(function (r) { $("#setupOut").innerHTML = 'Siap. Sheet data: <a href="' + esc(r.spreadsheetUrl) + '" target="_blank" rel="noopener">buka</a>' + (r.seeded ? " · " + r.seeded + " staf diimport" : ""); toast("Penjadual dipasang"); }).catch(function (e) { $("#setupOut").textContent = "Ralat: " + e.message; });
  };
}

// ---------- mula ----------
if (TOKEN) start(); else showLogin();
