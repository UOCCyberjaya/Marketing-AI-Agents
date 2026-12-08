// app.js - Marketing Flow · AI Agents (UoC). Laman statik GitHub Pages: tanpa pelayan, tanpa API, tanpa kunci.
// Data segmen dibaca dari data/*.json; suntingan, profil, hasil ejen disimpan dalam localStorage peranti ini.
// Ejen AI menjana prompt (prompts.js) untuk disalin ke AI pilihan pengguna; jawapan JSON ditampal semula.
"use strict";
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

// ---------- bahasa ----------
var LANG = localStorage.getItem("mk_lang") === "en" ? "en" : "ms";
function t(k, v) {
  var s = (I18N[LANG] && I18N[LANG][k]); if (s == null) s = I18N.ms[k]; if (s == null) s = k;
  if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : ""; });
  return s;
}
function hasT(k) { return I18N[LANG] && I18N[LANG][k] != null; }
function setLang(l) { LANG = l === "en" ? "en" : "ms"; localStorage.setItem("mk_lang", LANG); document.documentElement.lang = LANG === "en" ? "en" : "ms"; document.title = t("app_title"); render(); }
function locale() { return LANG === "en" ? "en-GB" : "ms-MY"; }

// ---------- storan tempatan ----------
function cget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function cset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast(t("storage_full"), true); } }

var SEED = {};                 // data asal dari data/*.json
var view = "home", sub = null;
var segUI = {};
var cDate = null;              // tarikh pakej Content yang sedang dipilih
var NEGERI = ["WP Kuala Lumpur", "Selangor", "WP Putrajaya", "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis", "Pulau Pinang", "Sabah", "Sarawak", "Terengganu", "WP Labuan", "Persekutuan"];
var STATUS_TERPILIH = ["Dicadang", "Dihubungi", "Lawatan", "MoU", "Aktif", "Tidak berjaya"];
var DEFAULT_PROFILE = { brand: "Universiti Cyberjaya", business: "", products: "", audience: "", location: "Malaysia", platforms: ["TikTok", "Instagram", "Facebook"], tone: "mesra, jujur, santai tapi profesional", language: "ms", usp: "", monthlyAdsBudgetRM: 1500, bigBudgetRM: 500, notes: "" };
function P() { return Object.assign({}, DEFAULT_PROFILE, cget("mk_profile", {})); }

// ---------- util ----------
function toast(msg, bad) {
  var el = $("#toast"); el.textContent = msg; el.className = "toast" + (bad ? " bad" : ""); el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(function () { el.hidden = true; }, bad ? 4200 : 2400);
}
function copy(text, msg) {
  var done = function () { toast(msg || t("copied")); };
  var fb = function () { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast(t("copy_fail"), true); } document.body.removeChild(ta); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fb); else fb();
}
function fmtTime(iso) {
  if (!iso) return "-"; var d = new Date(iso); if (isNaN(d)) return String(iso);
  return d.toLocaleDateString(locale(), { day: "2-digit", month: "short" }) + " " + d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
}
function linkify(u) { u = String(u || "").trim(); if (!u) return ""; if (!/^https?:\/\//i.test(u)) u = "https://" + u; return u; }
function telHref(x) { return "tel:" + String(x || "").replace(/[^+\d]/g, ""); }
function uid(p) { return (p || "n") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function download(name, text, type) {
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csvCell(v) { v = String(v == null ? "" : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function fullName() { return (localStorage.getItem("mk_name") || "").trim(); }
function initials() { var n = fullName().split(/\s+/).filter(Boolean); return n.length ? (n[0][0] + (n[1] ? n[1][0] : "")).toUpperCase() : "?"; }
function greeting() { var h = new Date().getHours(); return t(h < 12 ? "g_morning" : h < 14 ? "g_noon" : h < 19 ? "g_evening" : "g_night"); }
function today() { return todayISO(); }

// ---------- logo bergerak ----------
var LOGO_SRCS = ["assets/uoc-logo.png", "https://cyberjaya.edu.my/wp-content/uploads/2022/10/University-of-Cyberjaya-Logo.png"];
var LOGO_FALLBACK = '<svg viewBox="0 0 64 64" class="logo-fb" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f6bff"/><stop offset="1" stop-color="#14b8a6"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="url(#lg)"/><path d="M14 38c4 10 14 14 22 11 8-3 12-11 10-20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/><text x="32" y="38" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-weight="800" font-size="19" fill="#fff">UoC</text></svg>';
function logoHtml(size) {
  return '<span class="logo-anim ' + (size || "") + '" title="University of Cyberjaya"><span class="ring"></span><span class="ring r2"></span><span class="lbadge"><img src="' + LOGO_SRCS[0] + '" data-i="0" alt="University of Cyberjaya" referrerpolicy="no-referrer"><span class="shine"></span></span></span>';
}
document.addEventListener("error", function (e) {
  var im = e.target;
  if (!im || im.tagName !== "IMG" || im.getAttribute("data-i") == null) return;
  var i = Number(im.getAttribute("data-i")) + 1;
  if (i < LOGO_SRCS.length) { im.setAttribute("data-i", i); im.src = LOGO_SRCS[i]; }
  else { var sp = document.createElement("span"); sp.className = "fbwrap"; sp.innerHTML = LOGO_FALLBACK; im.replaceWith(sp); }
}, true);

// ---------- modal ----------
function openModal(html, mount) {
  $("#modalCard").innerHTML = '<button class="close" data-close aria-label="' + t("close") + '">✕</button>' + html; $("#modal").hidden = false; document.body.style.overflow = "hidden";
  if (mount) mount($("#modalCard"));
}
function closeModal() { $("#modal").hidden = true; document.body.style.overflow = ""; }

// ---------- data segmen (seed + suntingan tempatan) ----------
function getEdits(kind) { var e = cget("mk_ed_" + kind, null) || {}; return { add: e.add || [], chg: e.chg || {}, del: e.del || [] }; }
function segRowsAll(kind) {
  if (kind === "terpilih") return cget("mk_terpilih", []);
  var e = getEdits(kind);
  var base = (SEED[kind] || []).filter(function (r) { return e.del.indexOf(r.id) < 0; }).map(function (r) { return e.chg[r.id] ? Object.assign({}, r, e.chg[r.id], { _local: 1 }) : r; });
  return e.add.map(function (r) { return Object.assign({}, r, { _local: 1 }); }).concat(base);
}
function segSaveRow(kind, row) {
  var now = new Date().toISOString(); row.updatedAt = now;
  if (kind === "terpilih") {
    var list = cget("mk_terpilih", []);
    if (row.id) { var i = list.map(function (x) { return x.id; }).indexOf(row.id); if (i >= 0) list[i] = row; else list.unshift(row); } else { row.id = uid("tp"); list.unshift(row); }
    cset("mk_terpilih", list); return row;
  }
  var e = getEdits(kind);
  if (row.id) {
    var j = e.add.map(function (x) { return x.id; }).indexOf(row.id);
    if (j >= 0) e.add[j] = row; else e.chg[row.id] = row;
  } else { row.id = uid("n"); e.add.unshift(row); }
  cset("mk_ed_" + kind, e); return row;
}
function segDeleteRow(kind, id) {
  if (kind === "terpilih") { cset("mk_terpilih", cget("mk_terpilih", []).filter(function (x) { return x.id !== id; })); return; }
  var e = getEdits(kind), n = e.add.length; e.add = e.add.filter(function (x) { return x.id !== id; });
  if (e.add.length === n && e.del.indexOf(id) < 0) e.del.push(id);
  delete e.chg[id]; cset("mk_ed_" + kind, e);
}

// ---------- navigasi ----------
var NAV = [
  { id: "home", ic: "🏠" },
  { group: "g_seg" },
  { id: "sekolah", ic: "🏫" }, { id: "sponsorship", ic: "🎓" }, { id: "agensi", ic: "🏛️" }, { id: "terpilih", ic: "⭐" },
  { group: "g_ai" },
  { id: "flow", ic: "🤖", sub: ["research", "plan", "content", "creator", "ads", "owner"] },
  { group: "g_sys" },
  { id: "settings", ic: "⚙️" }
];
var SUBIC = { research: "🔎", plan: "🗺️", content: "✍️", creator: "🎬", ads: "📣", owner: "✅" };
var VIEWS = ["home", "sekolah", "sponsorship", "agensi", "terpilih", "flow", "research", "plan", "content", "creator", "ads", "owner", "settings"];
function pendingCount() { return cget("mk_dec", []).filter(function (a) { return a.status === "pending"; }).length; }
function navHtml() {
  var out = "", pend = pendingCount();
  NAV.forEach(function (n) {
    if (n.group) { out += '<div class="grp"><span>' + t(n.group) + "</span></div>"; return; }
    var active = view === n.id || (n.sub && n.sub.indexOf(view) >= 0);
    var item = function (id, ic, cls) { return '<button class="nav-i ' + (cls || "") + ((view === id) ? " on" : "") + '" data-go="' + id + '" title="' + esc(t("nav_" + id)) + '"><span class="ic">' + ic + '</span><span class="lb">' + t("nav_" + id) + (id === "owner" && pend ? '<b class="count">' + pend + "</b>" : "") + "</span></button>"; };
    if (n.sub) {
      out += '<div class="has-sub' + (active ? " active" : "") + '">' + item(n.id, n.ic) + '<div class="sub">' + n.sub.map(function (s) { return item(s, SUBIC[s], "s"); }).join("") + "</div></div>";
    } else out += item(n.id, n.ic);
  });
  return out;
}
function renderChrome() {
  $("#sideNav").innerHTML = navHtml();
  $("#topTitle").textContent = t("ttl_" + view);
  $("#userBtn").textContent = initials();
  $("#userBtn").title = fullName() || t("set_name");
  $("#langBM").className = LANG === "ms" ? "on" : ""; $("#langEN").className = LANG === "en" ? "on" : "";
  $("#sideLogoTxt").innerHTML = "<b>Marketing Flow</b><small>" + t("tagline") + "</small>";
  $("#menuClose").title = t("menu_close"); $("#menuBtn").title = t("menu"); $("#scrim").title = t("menu_close");
  var f = $("#sideFoot"); f.textContent = "University of Cyberjaya";
}
function go(v, s) {
  if (!v) return; view = v; sub = s || null;
  var h = "#" + v + (s ? "/" + s : ""); if (location.hash !== h) history.pushState(null, "", h);
  document.body.classList.remove("menu-open"); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  render(); window.scrollTo(0, 0);
}
function fromHash() { var h = location.hash.replace(/^#/, "").split("/"); if (h[0] && VIEWS.indexOf(h[0]) >= 0) { view = h[0]; sub = h[1] || null; } }
window.addEventListener("popstate", function () { fromHash(); render(); });

// ---------- menu: buka bila hover, boleh ditutup ----------
function menuClosed() { return document.body.classList.contains("menu-closed"); }
function toggleMenu() {
  if (window.matchMedia("(max-width: 899px)").matches) { document.body.classList.toggle("menu-open"); return; }
  document.body.classList.toggle("menu-closed"); localStorage.setItem("mk_menu_closed", menuClosed() ? "1" : "");
}
function closeMenu() {
  if (window.matchMedia("(max-width: 899px)").matches) document.body.classList.remove("menu-open");
  else { document.body.classList.add("menu-closed"); localStorage.setItem("mk_menu_closed", "1"); }
}

document.addEventListener("click", function (e) {
  var T = e.target;
  if (T.closest("[data-close]") || T.classList.contains("modal-bg")) closeModal();
  var c = T.closest("[data-copy]"); if (c) copy(c.getAttribute("data-copy"));
  var g = T.closest("[data-go]"); if (g) { e.preventDefault(); closeModal(); go(g.getAttribute("data-go"), g.getAttribute("data-sub")); }
  var pk = T.closest("[data-pick]"); if (pk) pickTerpilih(pk.getAttribute("data-pick"));
  var lg = T.closest("[data-lang]"); if (lg) setLang(lg.getAttribute("data-lang"));
  if (T.closest("#menuBtn")) toggleMenu();
  if (T.closest("#menuClose")) closeMenu();
  if (T.classList.contains("scrim")) document.body.classList.remove("menu-open");
  if (T.closest("#userBtn")) nameModal();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeModal(); document.body.classList.remove("menu-open"); } });

function nameModal() {
  openModal('<div class="head"><h2>' + t("set_name") + '</h2></div><form id="nameF"><label class="f"><span>' + t("full_name") + '</span><input type="text" name="n" value="' + esc(fullName()) + '" placeholder="' + esc(t("full_name_ph")) + '" required autofocus></label><div class="row"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>", function (el) {
    $("#nameF", el).onsubmit = function (e) { e.preventDefault(); localStorage.setItem("mk_name", e.target.n.value.trim().replace(/\s+/g, " ")); closeModal(); render(); };
  });
}

// ---------- render ----------
function render() {
  renderChrome();
  var fn = { home: renderHome, sekolah: renderSeg, sponsorship: renderSeg, agensi: renderSeg, terpilih: renderSeg, flow: renderFlow, research: renderAgent, plan: renderAgent, content: renderAgent, ads: renderAgent, creator: renderCreator, owner: renderOwner, settings: renderSettings }[view] || renderHome;
  fn();
}

// ===== Utama =====
function renderHome() {
  var cnt = function (k, f) { var r = segRowsAll(k); return (f ? r.filter(f) : r).length; };
  var terp = segRowsAll("terpilih").slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); }).slice(0, 5);
  var name = fullName(), d = new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  var R = cget("mk_res", {}), pend = pendingCount();
  var step = function (key, label, done) { return '<li class="row between"><span>' + label + '</span><span class="' + (done ? "chip ok" : "muted") + '">' + (done ? "✓ " + fmtTime(done) : t("not_yet")) + "</span></li>"; };
  var todayPack = (R.content || {})[today()];
  $("#main").innerHTML =
    '<section class="hero"><div class="hero-bg"></div><div class="hero-in">' + logoHtml("xl") +
    '<div class="hero-txt"><div class="hello">' + greeting() + ',</div><h1 class="who">' + (name ? esc(name) : '<span class="muted-w">' + t("your_name") + "</span>") + '</h1><div class="sub">' + esc(d) + " · Corporate Marketing, Sponsorship &amp; School</div>" +
    '<button class="btn glass sm" id="editName">✎ ' + (name ? t("change_name") : t("set_name")) + "</button></div></div></section>" +
    (!name ? '<div class="panel notice small">' + t("name_hint") + "</div>" : "") +
    '<div class="tiles">' +
    '<button class="tile t1" data-go="sekolah" data-sub="smk"><span class="ic">🏫</span><span class="n">' + cnt("sekolah", function (r) { return r.kategori === "SMK"; }) + '</span><span class="l">' + t("tile_smk") + "</span></button>" +
    '<button class="tile t4" data-go="sekolah" data-sub="swasta"><span class="ic">🌏</span><span class="n">' + cnt("sekolah", function (r) { return r.kategori !== "SMK"; }) + '</span><span class="l">' + t("tile_swasta") + "</span></button>" +
    '<button class="tile t2" data-go="sponsorship"><span class="ic">🎓</span><span class="n">' + cnt("sponsorship") + '</span><span class="l">' + t("tile_spons") + "</span></button>" +
    '<button class="tile t3" data-go="agensi"><span class="ic">🏛️</span><span class="n">' + cnt("agensi") + '</span><span class="l">' + t("tile_agensi") + "</span></button></div>" +
    '<div class="quick"><div class="panel"><div class="head"><h2>⭐ ' + t("nav_terpilih") + '</h2><button class="btn sm" data-go="terpilih">' + t("view_all", { n: cnt("terpilih") }) + "</button></div>" +
    (terp.length ? '<ul class="list">' + terp.map(function (r) { return '<li><div class="row between"><div><b>' + esc(r.sekolah) + '</b><div class="small muted">' + esc([r.daerah, r.negeri].filter(Boolean).join(" · ")) + (r.pic_staf ? " · PIC " + esc(r.pic_staf) : "") + '</div></div><span class="status ' + esc(String(r.status).split(" ")[0]) + '">' + esc(stLabel(r.status || "Dicadang")) + "</span></div></li>"; }).join("") + "</ul>" : '<div class="empty small">' + t("terp_empty") + "</div>") + "</div>" +
    '<div class="panel"><div class="head"><h2>🤖 ' + t("nav_flow") + '</h2><button class="btn sm" data-go="flow">' + t("open_flow") + '</button></div><ul class="list small">' +
    step("research", "01 " + t("nav_research"), (R.research || {}).savedAt) + step("plan", "02 " + t("nav_plan"), (R.plan || {}).savedAt) + step("content", "03 " + t("nav_content"), (todayPack || {}).savedAt) +
    '<li class="row between"><span>04 ' + t("nav_creator") + '</span><span class="muted">' + creatorProgress(today()) + "</span></li>" + step("ads", "05 " + t("nav_ads"), (R.ads || {}).savedAt) +
    '<li class="row between"><span>06 ' + t("nav_owner") + '</span><span class="' + (pend ? "chip warn" : "muted") + '">' + (pend ? t("pending_n", { n: pend }) : t("none_pending")) + "</span></li></ul></div></div>";
  $("#editName").onclick = nameModal;
}
function stLabel(s) { return hasT("st_" + s) ? t("st_" + s) : s; }
function creatorProgress(date) {
  var pack = (cget("mk_res", {}).content || {})[date]; if (!pack || !pack.data) return t("no_shotlist");
  var shots = pack.data.shot_list || [], fm = cget("mk_filmed", {})[date] || {};
  return Object.keys(fm).filter(function (k) { return fm[k]; }).length + "/" + shots.length + " " + t("shots_filmed");
}

// ===== Segmen =====
var SEG = {
  sekolah: {
    subs: [{ id: "smk", test: function (r) { return r.kategori === "SMK"; }, def: { kategori: "SMK", negeri: "Selangor" } }, { id: "swasta", test: function (r) { return r.kategori !== "SMK"; }, def: { kategori: "Antarabangsa", negeri: "Selangor" } }],
    filters: { smk: ["negeri", "daerah", "jenis"], swasta: ["kategori", "negeri", "daerah", "kurikulum"] },
    fields: [{ k: "kategori", t: "select", o: ["SMK", "Swasta", "Antarabangsa"] }, { k: "nama", req: true }, { k: "kod" }, { k: "negeri", t: "select", o: NEGERI }, { k: "daerah" }, { k: "jenis" }, { k: "kurikulum" }, { k: "alamat", t: "textarea" }, { k: "poskod" }, { k: "telefon" }, { k: "emel" }, { k: "laman" }, { k: "nota", t: "textarea" }],
    ttl: function (r) { return r.nama; }, sbt: function (r) { return [r.daerah, r.negeri].filter(Boolean).join(" · "); }, meta: function (r) { return [r.kategori === "SMK" ? r.jenis || "SMK" : r.kategori, r.kurikulum, r.kod].filter(Boolean); },
    extraBtn: function (r) { return '<button class="btn sm accent" data-pick="' + esc(r.id) + '">⭐ ' + t("make_terpilih") + "</button>"; }
  },
  sponsorship: {
    filters: { all: ["jenis", "peringkat", "ipts_layak"] },
    fields: [{ k: "nama", req: true }, { k: "penaja" }, { k: "jenis", t: "select", o: ["Biasiswa", "Pinjaman", "Pinjaman boleh ubah", "Bantuan", "Zakat"] }, { k: "peringkat" }, { k: "terbuka_untuk" }, { k: "syarat", t: "textarea" }, { k: "nilai" }, { k: "tempoh_permohonan" }, { k: "ipts_layak", t: "select", o: ["Ya", "Tidak", "Tidak pasti"] }, { k: "link" }, { k: "telefon" }, { k: "emel" }, { k: "nota", t: "textarea" }],
    ttl: function (r) { return r.nama; }, sbt: function (r) { return r.penaja; }, meta: function (r) { return [r.jenis, r.peringkat, r.ipts_layak === "Ya" ? t("ipts_yes") : r.ipts_layak === "Tidak" ? t("ipts_no") : "", r.tempoh_permohonan].filter(Boolean); }, webKey: "link"
  },
  agensi: {
    filters: { all: ["kategori", "negeri"] },
    fields: [{ k: "kategori", t: "select", o: ["Kerajaan Persekutuan", "Jabatan Pendidikan Negeri", "Pejabat Pendidikan Daerah", "Yayasan Negeri", "Agensi Kerajaan Lain", "Swasta / NGO / Persatuan"] }, { k: "nama", req: true }, { k: "negeri", t: "select", o: NEGERI }, { k: "peranan", t: "textarea" }, { k: "alamat", t: "textarea" }, { k: "telefon" }, { k: "emel" }, { k: "laman" }, { k: "pic" }, { k: "nota", t: "textarea" }],
    ttl: function (r) { return r.nama; }, sbt: function (r) { return [r.kategori, r.negeri].filter(Boolean).join(" · "); }, meta: function (r) { return [r.peranan].filter(Boolean); }
  },
  terpilih: {
    filters: { all: ["status", "negeri", "pic_staf"] },
    fields: [{ k: "sekolah", req: true }, { k: "kategori", t: "select", o: ["SMK", "Swasta", "Antarabangsa", "Lain"] }, { k: "negeri", t: "select", o: NEGERI }, { k: "daerah" }, { k: "alamat", t: "textarea" }, { k: "telefon" }, { k: "pic_sekolah" }, { k: "pic_staf" }, { k: "status", t: "select", o: STATUS_TERPILIH }, { k: "program" }, { k: "catatan", t: "textarea" }],
    ttl: function (r) { return r.sekolah; }, sbt: function (r) { return [r.daerah, r.negeri].filter(Boolean).join(" · ") + (r.pic_staf ? " · PIC " + r.pic_staf : ""); }, meta: function (r) { return [r.program].filter(Boolean); },
    statusKey: "status", noAi: true
  }
};
function segState(kind) { if (!segUI[kind]) segUI[kind] = { q: "", f: {}, limit: 60 }; return segUI[kind]; }
function segSub(kind) { var cfg = SEG[kind]; return cfg.subs ? (cfg.subs.filter(function (s) { return s.id === sub; })[0] || cfg.subs[0]) : null; }
function segRows(kind) {
  var cfg = SEG[kind], ui = segState(kind), rows = segRowsAll(kind), sc = segSub(kind);
  if (sc) rows = rows.filter(sc.test);
  var fkeys = cfg.filters[sc ? sc.id : "all"], base = rows;
  fkeys.forEach(function (k) { if (ui.f[k]) rows = rows.filter(function (r) { return String(r[k] || "") === ui.f[k]; }); });
  if (ui.q) { var q = ui.q.toLowerCase(); rows = rows.filter(function (r) { return Object.keys(r).some(function (k) { return k !== "id" && String(r[k] || "").toLowerCase().indexOf(q) >= 0; }); }); }
  return { rows: rows, base: base, fkeys: fkeys, sc: sc };
}
function renderSeg() {
  var kind = view, cfg = SEG[kind], ui = segState(kind);
  if (cfg.subs && !sub) sub = cfg.subs[0].id;
  var R = segRows(kind), rows = R.rows;
  var opts = function (k) { var seen = {}; R.base.forEach(function (r) { var v = String(r[k] || "").trim(); if (v) seen[v] = (seen[v] || 0) + 1; }); return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); }).map(function (v) { return '<option value="' + esc(v) + '" ' + (ui.f[k] === v ? "selected" : "") + ">" + esc(v) + " (" + seen[v] + ")</option>"; }).join(""); };
  $("#main").innerHTML =
    '<div class="head page-head"><div><h1>' + t("ttl_" + kind) + '</h1><div class="muted small">' + t("desc_" + kind) + '</div></div><div class="row wrap"><button class="btn sm primary" id="segAdd">+ ' + t("add") + '</button>' + (!cfg.noAi ? '<button class="btn sm" id="segAiBtn">✨ ' + t("ai_find") + "</button>" : "") + '<button class="btn sm" id="segCsv">⬇ CSV</button></div></div>' +
    (cfg.subs ? '<div class="subtabs">' + cfg.subs.map(function (s) { return '<button data-go="' + kind + '" data-sub="' + s.id + '" class="' + (s.id === sub ? "active" : "") + '">' + t("sub_" + s.id) + "</button>"; }).join("") + "</div>" : "") +
    '<div class="filters"><input type="search" id="segQ" placeholder="' + esc(t("search_ph")) + '" value="' + esc(ui.q) + '">' +
    R.fkeys.map(function (k) { return '<select data-f="' + k + '"><option value="">' + t("f_" + k) + ": " + t("all") + "</option>" + opts(k) + "</select>"; }).join("") +
    (ui.q || Object.keys(ui.f).some(function (k) { return ui.f[k]; }) ? '<button class="btn sm ghost" id="segClear">' + t("clear") + "</button>" : "") + "</div>" +
    '<div class="small muted" style="margin:0 2px 8px">' + t("n_records", { n: rows.length }) + (rows.length !== R.base.length ? " " + t("of_n", { n: R.base.length }) : "") + "</div>" +
    (!rows.length ? '<div class="empty">' + t("no_records") + (kind === "terpilih" ? " " + t("terp_hint") : "") + "</div>" :
      '<div class="reclist">' + rows.slice(0, ui.limit).map(function (r) { return segRow(kind, r); }).join("") + "</div>" + (rows.length > ui.limit ? '<div style="text-align:center;margin:12px 0"><button class="btn" id="segMore">' + t("show_more", { n: rows.length - ui.limit }) + "</button></div>" : ""));
  var main = $("#main");
  $("#segQ").oninput = function (e) { ui.q = e.target.value; ui.limit = 60; renderSeg(); var q = $("#segQ"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); };
  $$("select[data-f]", main).forEach(function (sel) { sel.onchange = function () { ui.f[sel.getAttribute("data-f")] = sel.value; ui.limit = 60; renderSeg(); }; });
  var cl = $("#segClear"); if (cl) cl.onclick = function () { ui.q = ""; ui.f = {}; renderSeg(); };
  var more = $("#segMore"); if (more) more.onclick = function () { ui.limit += 100; renderSeg(); };
  $("#segAdd").onclick = function () { segForm(kind, R.sc ? R.sc.def : {}); };
  var ai = $("#segAiBtn"); if (ai) ai.onclick = function () { segAiModal(kind); };
  $("#segCsv").onclick = function () {
    var keys = cfg.fields.map(function (f) { return f.k; }); if (kind !== "terpilih") keys.push("sumber");
    var csv = "﻿" + keys.join(",") + "\n" + rows.map(function (r) { return keys.map(function (k) { return csvCell(r[k]); }).join(","); }).join("\n");
    download(kind + "-" + today() + ".csv", csv, "text/csv;charset=utf-8");
  };
  main.onclick = function (e) {
    if (e.target.closest("a") || e.target.closest("[data-pick]")) return;
    var rec = e.target.closest(".rec[data-id]"); if (rec) segDetail(kind, rec.getAttribute("data-id"));
  };
}
function segRow(kind, r) {
  var cfg = SEG[kind], web = r[cfg.webKey || "laman"], meta = cfg.meta(r);
  return '<div class="rec" data-id="' + esc(r.id) + '"><div><div class="ttl">' + esc(cfg.ttl(r)) + (r._local ? ' <span class="chip local">' + t("local") + "</span>" : "") + '</div><div class="sub">' + esc(cfg.sbt(r)) + "</div></div>" +
    '<div class="acts">' + (cfg.statusKey ? '<span class="status ' + esc(String(r[cfg.statusKey] || "Dicadang").split(" ")[0]) + '">' + esc(stLabel(r[cfg.statusKey] || "Dicadang")) + "</span>" : "") + (r.telefon ? '<a class="btn sm" href="' + esc(telHref(r.telefon)) + '" title="' + esc(r.telefon) + '">📞</a>' : "") + (web ? '<a class="btn sm" href="' + esc(linkify(web)) + '" target="_blank" rel="noopener">🔗</a>' : "") + "</div>" +
    (meta.length ? '<div class="meta">' + meta.map(function (m) { return '<span class="chip">' + esc(String(m).length > 90 ? String(m).slice(0, 90) + "…" : m) + "</span>"; }).join("") + "</div>" : "") + "</div>";
}
function segDetail(kind, id) {
  var cfg = SEG[kind], r = segRowsAll(kind).filter(function (x) { return x.id === id; })[0]; if (!r) return;
  var kv = cfg.fields.filter(function (f) { return r[f.k]; }).map(function (f) {
    var v = r[f.k];
    if (f.k === "laman" || f.k === "link") v = '<a href="' + esc(linkify(v)) + '" target="_blank" rel="noopener">' + esc(v) + "</a>";
    else if (f.k === "telefon") v = '<a href="' + esc(telHref(v)) + '">' + esc(v) + "</a>";
    else if (f.k === "emel") v = '<a href="mailto:' + esc(v) + '">' + esc(v) + "</a>";
    else v = esc(v).replace(/\n/g, "<br>");
    return "<b>" + t("f_" + f.k) + "</b><div>" + v + "</div>";
  }).join("");
  if (r.sumber && /^https?:/.test(r.sumber)) kv += "<b>" + t("f_sumber") + '</b><div><a href="' + esc(r.sumber) + '" target="_blank" rel="noopener">' + esc(r.sumber.length > 60 ? r.sumber.slice(0, 60) + "…" : r.sumber) + "</a></div>";
  openModal('<div class="head"><div><h2>' + esc(cfg.ttl(r)) + '</h2><div class="muted small">' + esc(cfg.sbt(r)) + '</div></div></div><div class="kv">' + kv + "</div>" + (r.updatedAt ? '<div class="small muted" style="margin-top:12px">' + t("updated") + " " + fmtTime(r.updatedAt) + "</div>" : "") +
    '<div class="row wrap" style="margin-top:14px"><button class="btn primary" id="dEdit">' + t("edit") + "</button>" + (cfg.extraBtn ? cfg.extraBtn(r) : "") + '<button class="btn bad" id="dDel">' + t("delete") + "</button></div>", function (el) {
      $("#dEdit", el).onclick = function () { segForm(kind, r); };
      $("#dDel", el).onclick = function () { if (!confirm(t("confirm_del"))) return; segDeleteRow(kind, id); closeModal(); toast(t("deleted")); render(); };
    });
}
function segForm(kind, r) {
  var cfg = SEG[kind]; r = r || {};
  var html = '<div class="head"><h2>' + (r.id ? t("edit") : t("add")) + " · " + t("ttl_" + kind) + '</h2></div><form id="segF"><div class="grid2">' + cfg.fields.map(function (f) {
    var v = r[f.k] || "", lab = t("f_" + f.k);
    if (f.t === "select") return '<label class="f"><span>' + lab + '</span><select name="' + f.k + '">' + (f.req ? "" : '<option value="">-</option>') + f.o.map(function (o) { return "<option " + (v === o ? "selected" : "") + ' value="' + esc(o) + '">' + esc(stLabel(o)) + "</option>"; }).join("") + (v && f.o.indexOf(v) < 0 ? '<option selected value="' + esc(v) + '">' + esc(v) + "</option>" : "") + "</select></label>";
    if (f.t === "textarea") return '<label class="f" style="grid-column:1/-1"><span>' + lab + '</span><textarea name="' + f.k + '">' + esc(v) + "</textarea></label>";
    return '<label class="f"><span>' + lab + '</span><input type="text" name="' + f.k + '" value="' + esc(v) + '" ' + (f.req ? "required" : "") + "></label>";
  }).join("") + '</div><div class="row" style="margin-top:8px"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>";
  openModal(html, function (el) {
    $("#segF", el).onsubmit = function (e) {
      e.preventDefault();
      var row = Object.assign({}, r, { id: r.id }); delete row._local;
      new FormData(e.target).forEach(function (v, k) { row[k] = v; });
      segSaveRow(kind, row); closeModal(); toast(t("saved")); if (view !== kind) go(kind); else render();
    };
  });
}
function pickTerpilih(id) {
  var r = segRowsAll("sekolah").filter(function (x) { return x.id === id; })[0]; if (!r) return;
  closeModal();
  segForm("terpilih", { sekolah: r.nama, kategori: r.kategori, negeri: r.negeri, daerah: r.daerah, alamat: r.alamat, telefon: r.telefon, pic_staf: fullName(), status: "Dicadang" });
}
function segAiModal(kind) {
  var cfg = SEG[kind], fields = cfg.fields.map(function (f) { return f.k; }).filter(function (k) { return k !== "nota"; });
  var ph = t("aiph_" + kind);
  openModal('<div class="head"><div><h2>✨ ' + t("ai_find") + " · " + t("ttl_" + kind) + '</h2><div class="muted small">' + t("ai_find_desc") + '</div></div></div>' +
    '<label class="f"><span>1. ' + t("ai_q") + '</span><input type="text" id="aiQ" placeholder="' + esc(ph) + '"></label>' +
    '<div class="row wrap"><button class="btn primary" id="aiMk">' + t("make_prompt") + "</button></div>" +
    '<div id="aiStep2" hidden><label class="f" style="margin-top:12px"><span>2. ' + t("prompt") + '</span><textarea id="aiPrompt" rows="6" readonly></textarea></label>' + aiLinks("aiLinks") +
    '<label class="f" style="margin-top:12px"><span>3. ' + t("paste_reply") + '</span><textarea id="aiReply" rows="5" placeholder="[ { ... } ]"></textarea></label><button class="btn primary" id="aiParse">' + t("check_reply") + '</button></div><div id="aiOut" style="margin-top:12px"></div>', function (el) {
      var prompt = "";
      var make = function () {
        var q = $("#aiQ", el).value.trim(); if (!q) return toast(t("need_query"), true);
        prompt = segmentPrompt(kind, q, fields, LANG); $("#aiPrompt", el).value = prompt; $("#aiStep2", el).hidden = false; bindAiLinks(el, "aiLinks", function () { return prompt; });
      };
      $("#aiMk", el).onclick = make; $("#aiQ", el).onkeydown = function (e) { if (e.key === "Enter") make(); };
      $("#aiParse", el).onclick = function () {
        var arr = parseAiJson($("#aiReply", el).value, true);
        if (!arr || !arr.length) { $("#aiOut", el).innerHTML = '<div class="panel warn small">' + t("parse_fail") + "</div>"; return; }
        arr = arr.filter(function (x) { return x && typeof x === "object"; });
        $("#aiOut", el).innerHTML = '<div class="row between" style="margin:6px 0"><b>' + t("n_suggestions", { n: arr.length }) + '</b><button class="btn sm primary" id="aiAll">' + t("add_all") + "</button></div>" + arr.map(function (r, i) { return '<div class="rec" style="cursor:default"><div><div class="ttl">' + esc(cfg.ttl(r) || "?") + '</div><div class="sub">' + esc(cfg.sbt(r)) + '</div></div><div class="acts"><button class="btn sm" data-ai-add="' + i + '">' + t("add") + "</button></div></div>"; }).join("");
        var add = function (i, b) { if (b.disabled) return; var row = {}; Object.keys(arr[i]).forEach(function (k) { if (typeof arr[i][k] !== "object") row[k] = String(arr[i][k]); }); segSaveRow(kind, row); b.textContent = "✓"; b.disabled = true; };
        $$("[data-ai-add]", el).forEach(function (b) { b.onclick = function () { add(Number(b.getAttribute("data-ai-add")), b); }; });
        $("#aiAll", el).onclick = function () { $$("[data-ai-add]", el).forEach(function (b, i) { add(i, b); }); toast(t("all_added")); render(); };
      };
      $("#aiQ", el).focus();
    });
}

// ---------- pautan AI (salin prompt + buka) ----------
function aiLinks(id) {
  return '<div class="row wrap ailinks" id="' + id + '"><button class="btn sm primary" data-ai="copy">⧉ ' + t("copy_prompt") + '</button><a class="btn sm" data-ai="claude" target="_blank" rel="noopener">Claude ↗</a><a class="btn sm" data-ai="chatgpt" target="_blank" rel="noopener">ChatGPT ↗</a><a class="btn sm" data-ai="gemini" target="_blank" rel="noopener">Gemini ↗</a></div><div class="small muted" style="margin-top:6px">' + t("open_hint") + "</div>";
}
function bindAiLinks(root, id, getPrompt) {
  var box = $("#" + id, root); if (!box) return;
  var q = function () { return encodeURIComponent(getPrompt()); };
  var set = function () {
    var p = getPrompt(), ok = p.length < 6500;
    $('[data-ai="claude"]', box).href = ok ? "https://claude.ai/new?q=" + q() : "https://claude.ai/new";
    $('[data-ai="chatgpt"]', box).href = ok ? "https://chatgpt.com/?q=" + q() : "https://chatgpt.com/";
    $('[data-ai="gemini"]', box).href = "https://gemini.google.com/app";
  };
  set();
  $$("[data-ai]", box).forEach(function (el) { el.onclick = function () { set(); copy(getPrompt(), t("prompt_copied")); }; });
}

// ===== AI Marketing =====
var AGENTS = { research: { step: "01", ic: "🔎" }, plan: { step: "02", ic: "🗺️" }, content: { step: "03", ic: "✍️" }, ads: { step: "05", ic: "📣" } };
function ctx() { var p = P(); return { profile: p, res: cget("mk_res", {}), metrics: cget("mk_metrics", []), decisions: cget("mk_dec", []), filmed: cget("mk_filmed", {}), notes: cget("mk_cnotes", {}), bigBudgetRM: p.bigBudgetRM, date: cDate || today() }; }
function renderFlow() {
  var R = cget("mk_res", {}), pend = pendingCount();
  var node = function (id, step, human, done, extra) {
    return '<button class="fnode ' + (human ? "human" : "ai") + (done ? " done" : "") + '" data-go="' + id + '"><span class="step">' + step + '</span><span class="ic">' + SUBIC[id] + '</span><b>' + t("nav_" + id) + '</b><small>' + (human ? t("human") : t("ai_agent")) + '</small><span class="st">' + (extra || (done ? "✓ " + fmtTime(done) : t("not_yet"))) + "</span></button>";
  };
  var arrow = '<span class="farrow">→</span>';
  $("#main").innerHTML = '<div class="head page-head"><div><h1>' + t("ttl_flow") + '</h1><div class="muted small">' + t("flow_desc") + "</div></div></div>" +
    (!P().brand || !P().business ? '<div class="panel warn small">' + t("profile_warn") + ' <a href="#settings" data-go="settings"><b>' + t("nav_settings") + "</b></a></div>" : "") +
    '<div class="flow">' + node("research", "01", false, (R.research || {}).savedAt) + arrow + node("plan", "02", false, (R.plan || {}).savedAt) + arrow + node("content", "03", false, ((R.content || {})[today()] || {}).savedAt) + arrow + node("creator", "04", true, null, creatorProgress(today())) + arrow + node("ads", "05", false, (R.ads || {}).savedAt) + arrow + node("owner", "06", true, null, pend ? t("pending_n", { n: pend }) : t("none_pending")) + "</div>" +
    '<div class="panel"><h2>' + t("how_title") + '</h2><ol class="how">' + [1, 2, 3, 4].map(function (i) { return "<li>" + t("how_" + i) + "</li>"; }).join("") + "</ol></div>";
}
function renderAgent() {
  var agent = view, A = AGENTS[agent], c = ctx(), R = c.res;
  if (agent === "content" && !cDate) cDate = today();
  var saved = agent === "content" ? (R.content || {})[cDate] : R[agent];
  var prompt = PROMPTS[agent](ctx());
  $("#main").innerHTML = '<div class="head page-head"><div><div class="caps">' + A.step + " · " + t("ai_agent") + "</div><h1>" + A.ic + " " + t("nav_" + agent) + '</h1><div class="muted small">' + t("agent_desc_" + agent) + "</div></div>" +
    (agent === "content" ? '<label class="f inline"><span>' + t("date") + '</span><input type="date" id="cDate" value="' + esc(cDate) + '"></label>' : "") + "</div>" +
    (!c.profile.business ? '<div class="panel warn small">' + t("profile_warn") + ' <a href="#settings" data-go="settings"><b>' + t("nav_settings") + "</b></a></div>" : "") +
    '<div class="panel step-panel"><div class="stephead"><span class="n">1</span><h2>' + t("step_prompt") + '</h2></div><textarea id="prompt" rows="9" readonly>' + esc(prompt) + '</textarea><div class="small muted" style="margin:4px 0 8px">' + prompt.length.toLocaleString() + " " + t("chars") + "</div>" + aiLinks("agLinks") + "</div>" +
    '<div class="panel step-panel"><div class="stephead"><span class="n">2</span><h2>' + t("step_paste") + '</h2></div><textarea id="reply" rows="6" placeholder="{ ... }"></textarea><div class="row wrap" style="margin-top:8px"><button class="btn primary" id="saveReply">' + t("save_result") + "</button>" + (saved ? '<button class="btn bad" id="clearRes">' + t("clear_result") + "</button>" : "") + "</div></div>" +
    '<div class="panel step-panel"><div class="stephead"><span class="n">3</span><h2>' + t("step_result") + "</h2>" + (saved ? '<span class="small muted">' + t("saved_at") + " " + fmtTime(saved.savedAt) + "</span>" : "") + "</div>" +
    (saved ? '<div class="result">' + (saved.data ? resultHtml(saved.data) : '<div class="panel warn small">' + t("raw_only") + '</div><pre class="raw">' + esc(saved.raw) + "</pre>") + "</div>" : '<div class="empty small">' + t("no_result") + "</div>") + "</div>";
  bindAiLinks($("#main"), "agLinks", function () { return $("#prompt").value; });
  var cd = $("#cDate"); if (cd) cd.onchange = function () { cDate = cd.value || today(); render(); };
  $("#saveReply").onclick = function () {
    var raw = $("#reply").value.trim(); if (!raw) return toast(t("paste_first"), true);
    var data = parseAiJson(raw, false), res = cget("mk_res", {}), item = { savedAt: new Date().toISOString(), raw: raw, data: data };
    if (agent === "content") { res.content = res.content || {}; if (data) data.date = data.date || cDate; res.content[cDate] = item; } else res[agent] = item;
    cset("mk_res", res);
    if (data && (agent === "plan" || agent === "ads")) queueDecisions(agent, data);
    toast(data ? t("saved") : t("saved_raw"), !data); render();
  };
  var cl = $("#clearRes"); if (cl) cl.onclick = function () { if (!confirm(t("confirm_clear"))) return; var res = cget("mk_res", {}); if (agent === "content") delete (res.content || {})[cDate]; else delete res[agent]; cset("mk_res", res); render(); };
}
function kl(k) { return hasT("k_" + k) ? t("k_" + k) : String(k).replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); }); }
function rv(v, key) {
  if (v == null || v === "") return "";
  if (Array.isArray(v)) {
    if (!v.length) return "";
    if (typeof v[0] !== "object") {
      if (key === "hashtags" || key === "source_shot_ids") return '<div class="chips">' + v.map(function (x) { return '<span class="chip">' + esc(x) + "</span>"; }).join("") + "</div>" + (key === "hashtags" ? '<button class="cp" data-copy="' + esc(v.join(" ")) + '">⧉ ' + t("copy") + "</button>" : "");
      return '<ul class="bul">' + v.map(function (x) { return "<li>" + esc(x) + (String(x).length > 30 ? ' <button class="cp" data-copy="' + esc(x) + '" title="' + esc(t("copy")) + '">⧉</button>' : "") + "</li>"; }).join("") + "</ul>";
    }
    return '<div class="cards">' + v.map(function (o) { return '<div class="rc">' + objRows(o) + "</div>"; }).join("") + "</div>";
  }
  if (typeof v === "object") return '<div class="rc flat">' + objRows(v) + "</div>";
  var s = String(v); return '<span class="tx">' + esc(s).replace(/\n/g, "<br>") + "</span>" + (s.length > 60 ? ' <button class="cp" data-copy="' + esc(s) + '" title="' + esc(t("copy")) + '">⧉</button>' : "");
}
function objRows(o) {
  return Object.keys(o).map(function (k) { var x = o[k]; if (x === "" || x == null || (Array.isArray(x) && !x.length)) return ""; return '<div class="kvl"><b>' + kl(k) + "</b><div>" + rv(x, k) + "</div></div>"; }).join("");
}
function resultHtml(data) {
  return Object.keys(data).map(function (k) { var h = rv(data[k], k); return h ? '<div class="sec"><h3>' + kl(k) + "</h3>" + h + "</div>" : ""; }).join("");
}
function queueDecisions(agent, data) {
  var big = P().bigBudgetRM, list = cget("mk_dec", []), ds = (data.big_decisions || []).slice();
  if (agent === "plan" && data.budget && (Number(data.budget.ads_rm) || 0) >= big) ds.push({ title: t("weekly_ads_budget"), detail: data.budget.note, amount_rm: data.budget.ads_rm, needs_owner: true });
  ds.forEach(function (d) {
    if (!d || !d.title) return; if (!(d.needs_owner || (Number(d.amount_rm) || 0) >= big)) return;
    if (list.some(function (x) { return x.status === "pending" && x.agent === agent && x.title === d.title; })) return;
    list.unshift({ id: uid("ap"), agent: agent, title: d.title, detail: d.detail || "", amount_rm: Number(d.amount_rm) || 0, status: "pending", createdAt: new Date().toISOString(), note: "" });
  });
  cset("mk_dec", list);
}

// ===== Content creator (manusia) =====
function renderCreator() {
  var R = cget("mk_res", {}), dates = Object.keys(R.content || {}).sort().reverse();
  if (!cDate || (dates.length && dates.indexOf(cDate) < 0 && dates.indexOf(today()) >= 0)) cDate = today();
  var pack = (R.content || {})[cDate], shots = pack && pack.data ? (pack.data.shot_list || []) : [], fm = cget("mk_filmed", {})[cDate] || {}, notes = cget("mk_cnotes", {})[cDate] || "";
  var done = shots.filter(function (s) { return fm[s.id]; }).length;
  var metrics = cget("mk_metrics", []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 30);
  var plats = P().platforms.length ? P().platforms : ["TikTok", "Instagram", "Facebook"];
  $("#main").innerHTML = '<div class="head page-head"><div><div class="caps">04 · ' + t("human") + "</div><h1>🎬 " + t("nav_creator") + '</h1><div class="muted small">' + t("agent_desc_creator") + '</div></div><label class="f inline"><span>' + t("date") + '</span><input type="date" id="cDate" value="' + esc(cDate) + '"></label></div>' +
    '<div class="panel"><div class="head"><h2>' + t("shot_list") + '</h2><span class="chip ' + (shots.length && done === shots.length ? "ok" : "") + '">' + done + "/" + shots.length + "</span></div>" +
    (!shots.length ? '<div class="empty small">' + t("no_pack") + ' <a href="#content" data-go="content"><b>' + t("nav_content") + "</b></a></div>" :
      '<div class="progress"><i style="width:' + Math.round(done / shots.length * 100) + '%"></i></div><ul class="shots">' + shots.map(function (s) {
        return '<li class="' + (fm[s.id] ? "on" : "") + '"><label><input type="checkbox" data-shot="' + esc(s.id) + '" ' + (fm[s.id] ? "checked" : "") + '><span><b>' + esc(s.id) + "</b> · " + esc(s.scene) + '<small>' + [s.shot_type, s.duration_s ? s.duration_s + "s" : "", s.props, s.talent].filter(Boolean).map(esc).join(" · ") + (s.notes ? "<br>" + esc(s.notes) : "") + "</small></span></label></li>";
      }).join("") + "</ul>" + '<label class="f"><span>' + t("creator_notes") + '</span><textarea id="cNotes" rows="3">' + esc(notes) + "</textarea></label>") + "</div>" +
    '<div class="panel"><h2>' + t("metrics") + '</h2><div class="small muted" style="margin-bottom:8px">' + t("metrics_desc") + '</div><form id="mF" class="grid4"><label class="f"><span>' + t("date") + '</span><input type="date" name="date" value="' + today() + '" required></label><label class="f"><span>' + t("platform") + '</span><select name="platform">' + plats.map(function (p) { return "<option>" + esc(p) + "</option>"; }).join("") + '</select></label><label class="f"><span>' + t("post") + '</span><input type="text" name="post"></label>' +
    ["views", "likes", "comments", "shares", "spend_rm", "leads"].map(function (k) { return '<label class="f"><span>' + t("m_" + k) + '</span><input type="number" min="0" step="any" name="' + k + '"></label>'; }).join("") + '<div class="f" style="align-self:end"><button class="btn primary" type="submit">+ ' + t("add") + "</button></div></form>" +
    (metrics.length ? '<div class="tablewrap"><table class="tbl"><thead><tr><th>' + t("date") + "</th><th>" + t("platform") + "</th><th>" + t("post") + "</th><th>👁</th><th>❤</th><th>💬</th><th>↗</th><th>RM</th><th>Leads</th><th></th></tr></thead><tbody>" + metrics.map(function (m) { return "<tr><td>" + esc(m.date) + "</td><td>" + esc(m.platform) + "</td><td>" + esc(m.post || "") + "</td><td>" + (m.views || 0) + "</td><td>" + (m.likes || 0) + "</td><td>" + (m.comments || 0) + "</td><td>" + (m.shares || 0) + "</td><td>" + (m.spend_rm || 0) + "</td><td>" + (m.leads || 0) + '</td><td><button class="btn sm ghost" data-delm="' + esc(m.id) + '">✕</button></td></tr>'; }).join("") + "</tbody></table></div>" : "") + "</div>";
  $("#cDate").onchange = function (e) { cDate = e.target.value || today(); render(); };
  $$("[data-shot]").forEach(function (cb) { cb.onchange = function () { var all = cget("mk_filmed", {}); all[cDate] = all[cDate] || {}; all[cDate][cb.getAttribute("data-shot")] = cb.checked; cset("mk_filmed", all); renderCreator(); }; });
  var cn = $("#cNotes"); if (cn) cn.onchange = function () { var all = cget("mk_cnotes", {}); all[cDate] = cn.value; cset("mk_cnotes", all); toast(t("saved")); };
  $("#mF").onsubmit = function (e) {
    e.preventDefault(); var row = { id: uid("m") }; new FormData(e.target).forEach(function (v, k) { row[k] = ["date", "platform", "post"].indexOf(k) >= 0 ? v : Number(v) || 0; });
    var all = cget("mk_metrics", []); all.push(row); cset("mk_metrics", all); toast(t("saved")); renderCreator();
  };
  $$("[data-delm]").forEach(function (b) { b.onclick = function () { cset("mk_metrics", cget("mk_metrics", []).filter(function (m) { return m.id !== b.getAttribute("data-delm"); })); renderCreator(); }; });
}

// ===== Kelulusan Owner =====
function renderOwner() {
  var list = cget("mk_dec", []), agentName = { plan: t("nav_plan"), ads: t("nav_ads") };
  var card = function (a) {
    return '<div class="panel dec ' + a.status + '"><div class="row between"><div><b>' + esc(a.title) + '</b><div class="small muted">' + esc(agentName[a.agent] || a.agent) + " · " + fmtTime(a.createdAt) + (a.amount_rm ? " · RM" + Number(a.amount_rm).toLocaleString() : "") + '</div></div><span class="chip ' + (a.status === "approved" ? "ok" : a.status === "rejected" ? "bad" : "warn") + '">' + t("dec_" + a.status) + "</span></div>" + (a.detail ? '<p class="small">' + esc(a.detail) + "</p>" : "") +
      '<div class="row wrap"><input type="text" data-note="' + esc(a.id) + '" placeholder="' + esc(t("owner_note")) + '" value="' + esc(a.note || "") + '" style="flex:1;min-width:160px"><button class="btn sm ok" data-decide="approved" data-id="' + esc(a.id) + '">✓ ' + t("approve") + '</button><button class="btn sm bad" data-decide="rejected" data-id="' + esc(a.id) + '">✕ ' + t("reject") + '</button><button class="btn sm ghost" data-decide="del" data-id="' + esc(a.id) + '">🗑</button></div></div>';
  };
  var pend = list.filter(function (a) { return a.status === "pending"; }), rest = list.filter(function (a) { return a.status !== "pending"; });
  $("#main").innerHTML = '<div class="head page-head"><div><div class="caps">06 · ' + t("human") + "</div><h1>✅ " + t("nav_owner") + '</h1><div class="muted small">' + t("agent_desc_owner") + '</div></div><button class="btn sm" id="decAdd">+ ' + t("add") + "</button></div>" +
    (pend.length ? pend.map(card).join("") : '<div class="empty">' + t("none_pending") + "</div>") + (rest.length ? '<h3 style="margin:18px 2px 8px">' + t("history") + "</h3>" + rest.map(card).join("") : "");
  $$("[data-decide]").forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute("data-id"), st = b.getAttribute("data-decide"), all = cget("mk_dec", []);
      if (st === "del") { if (!confirm(t("confirm_del"))) return; all = all.filter(function (x) { return x.id !== id; }); }
      else all.forEach(function (x) { if (x.id === id) { x.status = st; x.decidedAt = new Date().toISOString(); var n = $('[data-note="' + id + '"]'); x.note = n ? n.value : x.note; } });
      cset("mk_dec", all); render();
    };
  });
  $("#decAdd").onclick = function () {
    openModal('<div class="head"><h2>' + t("add") + '</h2></div><form id="dF"><label class="f"><span>' + t("title") + '</span><input type="text" name="title" required></label><label class="f"><span>' + t("detail") + '</span><textarea name="detail"></textarea></label><label class="f"><span>RM</span><input type="number" name="amount_rm" min="0" step="any"></label><div class="row"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>", function (el) {
      $("#dF", el).onsubmit = function (e) { e.preventDefault(); var d = {}; new FormData(e.target).forEach(function (v, k) { d[k] = v; }); var all = cget("mk_dec", []); all.unshift({ id: uid("ap"), agent: "manual", title: d.title, detail: d.detail, amount_rm: Number(d.amount_rm) || 0, status: "pending", createdAt: new Date().toISOString(), note: "" }); cset("mk_dec", all); closeModal(); render(); };
    });
  };
}

// ===== Tetapan =====
function renderSettings() {
  var p = P();
  var inp = function (k, lab, type, extra) { return '<label class="f"><span>' + lab + '</span><input type="' + (type || "text") + '" name="' + k + '" value="' + esc(Array.isArray(p[k]) ? p[k].join(", ") : p[k]) + '" ' + (extra || "") + "></label>"; };
  var ta = function (k, lab) { return '<label class="f" style="grid-column:1/-1"><span>' + lab + '</span><textarea name="' + k + '" rows="2">' + esc(p[k]) + "</textarea></label>"; };
  $("#main").innerHTML = '<div class="head page-head"><div><h1>' + t("ttl_settings") + '</h1><div class="muted small">' + t("settings_desc") + "</div></div></div>" +
    '<div class="panel"><h2>' + t("your_name") + '</h2><form id="nF" class="row wrap"><input type="text" name="n" value="' + esc(fullName()) + '" placeholder="' + esc(t("full_name_ph")) + '" style="flex:1;min-width:220px"><button class="btn primary" type="submit">' + t("save") + "</button></form></div>" +
    '<div class="panel"><h2>' + t("biz_profile") + '</h2><div class="small muted" style="margin-bottom:8px">' + t("biz_profile_desc") + '</div><form id="pF"><div class="grid2">' + inp("brand", t("p_brand")) + inp("business", t("p_business")) + ta("products", t("p_products")) + ta("audience", t("p_audience")) + inp("location", t("p_location")) + inp("platforms", t("p_platforms")) + inp("tone", t("p_tone")) + inp("usp", t("p_usp")) +
    '<label class="f"><span>' + t("p_language") + '</span><select name="language"><option value="ms" ' + (p.language === "ms" ? "selected" : "") + ">Bahasa Malaysia</option><option value=\"en\" " + (p.language === "en" ? "selected" : "") + ">English</option><option value=\"mix\" " + (p.language === "mix" ? "selected" : "") + ">BM + English</option></select></label>" +
    inp("monthlyAdsBudgetRM", t("p_budget"), "number", 'min="0"') + inp("bigBudgetRM", t("p_big"), "number", 'min="0"') + ta("notes", t("p_notes")) + '</div><div class="row" style="margin-top:8px"><button class="btn primary" type="submit">' + t("save") + "</button></div></form></div>" +
    '<div class="panel"><h2>' + t("data_tools") + '</h2><div class="small muted" style="margin-bottom:10px">' + t("data_desc") + '</div><div class="row wrap"><button class="btn" id="exAll">⬇ ' + t("export_all") + '</button><label class="btn" for="imFile" style="cursor:pointer">⬆ ' + t("import_all") + '</label><input type="file" id="imFile" accept="application/json,.json" hidden><button class="btn bad" id="resetAll">' + t("reset_all") + "</button></div></div>" +
    '<div class="panel"><h2>' + t("about") + '</h2><ul class="bul small"><li>' + t("about_1") + "</li><li>" + t("about_2") + "</li><li>" + t("about_3") + "</li></ul></div>";
  $("#nF").onsubmit = function (e) { e.preventDefault(); localStorage.setItem("mk_name", e.target.n.value.trim().replace(/\s+/g, " ")); toast(t("saved")); renderChrome(); };
  $("#pF").onsubmit = function (e) {
    e.preventDefault(); var o = {}; new FormData(e.target).forEach(function (v, k) { o[k] = v; });
    o.platforms = String(o.platforms || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    o.monthlyAdsBudgetRM = Number(o.monthlyAdsBudgetRM) || 0; o.bigBudgetRM = Number(o.bigBudgetRM) || 0;
    cset("mk_profile", o); toast(t("saved"));
  };
  $("#exAll").onclick = function () { var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^mk_/.test(k)) o[k] = localStorage.getItem(k); } download("marketing-flow-backup-" + today() + ".json", JSON.stringify({ app: "marketing-flow", version: 1, data: o }, null, 1), "application/json"); };
  $("#imFile").onchange = function (e) {
    var f = e.target.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () {
      try { var j = JSON.parse(rd.result); if (!j || j.app !== "marketing-flow" || !j.data) throw 0; if (!confirm(t("confirm_import"))) return; Object.keys(j.data).forEach(function (k) { if (/^mk_/.test(k)) localStorage.setItem(k, j.data[k]); }); toast(t("imported")); setTimeout(function () { location.reload(); }, 600); }
      catch (err) { toast(t("import_fail"), true); }
    }; rd.readAsText(f);
  };
  $("#resetAll").onclick = function () { if (!confirm(t("confirm_reset"))) return; Object.keys(localStorage).filter(function (k) { return /^mk_/.test(k) && k !== "mk_lang"; }).forEach(function (k) { localStorage.removeItem(k); }); location.reload(); };
}

// ---------- mula ----------
function boot() {
  document.documentElement.lang = LANG === "en" ? "en" : "ms"; document.title = t("app_title");
  if (localStorage.getItem("mk_menu_closed") && !window.matchMedia("(max-width: 899px)").matches) document.body.classList.add("menu-closed");
  $("#sideLogo").innerHTML = logoHtml("sm");
  fromHash();
  var kinds = ["sekolah", "sponsorship", "agensi"];
  Promise.all(kinds.map(function (k) { return fetch("data/" + k + ".json").then(function (r) { if (!r.ok) throw new Error(k + " " + r.status); return r.json(); }); }))
    .then(function (all) { kinds.forEach(function (k, i) { SEED[k] = all[i]; }); $("#app").hidden = false; render(); })
    .catch(function (e) { $("#app").hidden = false; $("#main").innerHTML = '<div class="panel warn">' + t("load_fail") + "<br><small>" + esc(e.message) + "</small></div>"; renderChrome(); });
}
boot();
